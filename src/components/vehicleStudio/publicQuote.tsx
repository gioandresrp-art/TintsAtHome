"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { QuoteForm } from "../quoteForm";
import type { QuoteConfiguration } from "@/service/quoteInput";
import type { QuoteFormValues } from "@/types/globalTypes";

type Localized = { en: string; es: string };
type Film = { id: string; name: Localized; benefits?: Localized; warranty?: Localized; shades: number[] };
type Catalog = { portfolio: string; revision: number; content: {
  films: Film[]; services: {code: string; name: Localized; description?: Localized}[]; coverage: { mobile: string[]; shop: string[] }; forms: { quote: boolean; marketing?: Localized };
  promotions: { title: Localized; description: Localized }[]; gallery: { path: string; alt: Localized }[];
  contact: { phone?: string; email?: string };
} };
type Preview = { covered: boolean; revision?: number; totalCents: number | null; slots: string[] };
type Turnstile = {
  render: (element: HTMLElement, config: { sitekey: string; action: string; callback: (token: string) => void;
    "expired-callback": () => void; "error-callback": () => void }) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
const widgetApi = () => (window as Window & { turnstile?: Turnstile }).turnstile;

const endpoint = process.env.NEXT_PUBLIC_TINTS_WEB_QUOTE_URL;
const siteKey = process.env.NEXT_PUBLIC_TINTS_TURNSTILE_SITE_KEY;
// The internal-app intake stays off until it is explicitly enabled. Quotes are delivered through /api/quotes (Resend) meanwhile.
export const publicQuoteEnabled = Boolean(endpoint) && process.env.NEXT_PUBLIC_TINTS_APP_INTAKE === "1";

async function api<T>(payload: object, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(18000);
  const response = await fetch(endpoint!, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload), signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.error ?? "unavailable");
  }
  return await response.json() as T;
}

export function usePublicQuoteCatalog() {
  const [catalog, setCatalog] = useState<Catalog[]>();
  useEffect(() => {
    if (!publicQuoteEnabled) return;
    const abort = new AbortController();
    void api<Catalog[]>({ action: "catalog" }, abort.signal).then(setCatalog).catch(() => {});
    return () => abort.abort();
  }, []);
  return catalog;
}

export function publicQuoteArea(catalog: Catalog[] | undefined, mode: QuoteConfiguration["installation"], zip: string) {
  const key = mode === "Shop" ? "shop" : mode === "Mobile" ? "mobile" : undefined;
  if (!key) return undefined;
  const matches = catalog?.filter(area => area.content.forms.quote && area.content.coverage[key].includes(zip));
  return matches?.length === 1 ? matches[0] : undefined;
}

const copy = {
  es: { incomplete: "Completa el vehículo, los cristales, la modalidad y el ZIP para cotizar.",
    missing: "El ZIP no tiene cobertura publicada para esta modalidad.", loading: "Verificando disponibilidad y horarios…", retry: "Volver a consultar",
    manual: "El equipo revisará esta cotización.", slot: "Horario preferido",
    any: "Sin horario específico", mobile: "Los horarios móviles son aproximados. El equipo verifica la ruta y confirma el horario con la dirección exacta.",
    shop: "La hora queda solicitada. El equipo la confirma después de verificar la disponibilidad.",
    sent: "Solicitud registrada", error: "No pudimos verificar la solicitud. Intenta nuevamente.", conflict: "Los detalles de la cotización cambiaron. Revisa la nueva opción y vuelve a enviar.",
    challenge: "Completa la verificación para enviar.", configured: "El formulario aún no está habilitado.", shades: "Tonalidades", warranty: "Garantía", advice: "Quiero asesoría",
    contact: "Contacto comercial", diagram: "Vista 2D de cristales", optional3d: "Vista 3D", optional2d: "Vista 2D",
  },
  en: { incomplete: "Complete vehicle, glass, installation type and ZIP to get a quote.",
    missing: "This installation type has no published coverage for the ZIP.", loading: "Checking availability and times…", retry: "Check again",
    manual: "Our team will review your quote.", slot: "Preferred time",
    any: "No specific time", mobile: "Mobile times are approximate. Our team checks the route and confirms the time using your exact address.",
    shop: "This is a requested time. Our team confirms it after checking availability.",
    sent: "Request received", error: "We could not verify the request. Try again.", conflict: "The quote details changed. Review the updated option and resubmit.",
    challenge: "Complete verification before sending.", configured: "The form is not enabled yet.", shades: "Shades", warranty: "Warranty", advice: "Ask for advice",
    contact: "Business contact", diagram: "2D glass view", optional3d: "3D view", optional2d: "2D view",
  },
};
export const publicQuoteCopy = copy;

export function PublicQuoteForm({ locale, vehicle, film, area, visible }: {
  locale: "es" | "en"; vehicle: QuoteConfiguration; film: string; area?: Catalog; visible: boolean;
}) {
  const t = copy[locale];
  const quote = { body: vehicle.body, year: vehicle.year.trim(), make: vehicle.make.trim(), model: vehicle.model.trim(),
    zip: vehicle.zip, mode: vehicle.installation === "Shop" ? "shop" : vehicle.installation === "Mobile" ? "mobile" : "",
    film, glass: vehicle.glass, language: locale };
  const quoteKey = JSON.stringify(quote);
  const complete = /^\d{4}$/.test(quote.year) && Boolean(quote.make && quote.model && quote.mode) && /^\d{5}$/.test(quote.zip)
    && Object.values(quote.glass).some(shade => shade !== undefined && shade !== "none");
  const [preview, setPreview] = useState<{ key: string; data: Preview }>();
  const [failure, setFailure] = useState("");
  const [receipt, setReceipt] = useState("");
  const [reload, setReload] = useState(0);
  const [timing, setTiming] = useState({ key: "", slot: "" });
  const [marketing, setMarketing] = useState("");
  const [captchaReady, setCaptchaReady] = useState(false);
  const [token, setToken] = useState("");
  const [widgetNeedsRetry, setWidgetNeedsRetry] = useState(false);
  const widgetHost = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const attempt = useRef<{ key: string; id: string } | null>(null);
  const shown = preview?.key === quoteKey ? preview.data : undefined;
  const time = timing.key === quoteKey ? timing.slot : "";
  const consentNotice = area && area.revision === shown?.revision ? area.content.forms.marketing : undefined;
  const noticeKey = consentNotice ? area?.portfolio + ":" + shown?.revision : "";
  const optedIn = Boolean(noticeKey && marketing === noticeKey);

  useEffect(() => {
    if (!visible || !complete) return;
    const abort = new AbortController();
    void api<Preview>({ action: "preview", quote: JSON.parse(quoteKey) }, abort.signal)
      .then(result => { if (!abort.signal.aborted) setPreview({ key: quoteKey, data: result }); })
      .catch(() => { if (!abort.signal.aborted) setFailure("unavailable"); });
    return () => abort.abort();
  }, [complete, quoteKey, reload, visible]);

  const canSend = Boolean(visible && shown?.covered && siteKey && !receipt);
  useEffect(() => {
    const turnstile = widgetApi();
    if (!canSend || !captchaReady || !widgetHost.current || !turnstile || !siteKey) return;
    const id = turnstile.render(widgetHost.current, { sitekey: siteKey, action: "automotive_quote", callback: (value) => { setWidgetNeedsRetry(false); setToken(value); },
      "expired-callback": () => { setToken(""); setWidgetNeedsRetry(true); },
      "error-callback": () => { setToken(""); setWidgetNeedsRetry(true); } });
    widgetId.current = id;
    return () => { turnstile.remove(id); widgetId.current = undefined; setToken(""); };
  }, [captchaReady, canSend]);

  async function submit(contact: QuoteFormValues, website: FormDataEntryValue | null) {
    if (!shown?.covered || !shown.revision || !siteKey || !token) { setFailure("challenge"); throw new Error("Verification required"); }
    const tracking = Object.fromEntries(Array.from(new URLSearchParams(window.location.search).entries())
      .filter(([key]) => ["ref", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].includes(key)));
    const payload = { quote, tracking, slot: time || null, revision: shown.revision, totalCents: shown.totalCents, website,
      contact: { name: [contact.firstName, contact.lastName].filter(Boolean).join(" "), email: contact.email, phone: contact.phone,
        notes: contact.message.trim().replace(/\s+/g, " "), marketing: optedIn } };
    const key = JSON.stringify(payload);
    if (attempt.current?.key !== key) attempt.current = { key, id: crypto.randomUUID() };
    setFailure("");
    try {
      const result = await api<{ receipt: string; eventId: string }>({ action: "submit", ...payload, id: attempt.current.id, challenge: token });
      setReceipt(result.receipt);
      // The receipt is the canonical event ID for future consent-aware attribution. No tags or external conversions are sent here.
    } catch (error) {
      const code = error instanceof Error ? error.message : "unavailable";
      setFailure(code);
      if (code === "slot_changed" || code === "refresh_quote") {
        setPreview(undefined); setTiming({ key: "", slot: "" }); setReload(n => n + 1);
      }
      if (widgetId.current) widgetApi()?.reset(widgetId.current);
      setToken("");
      throw error;
    }
  }

  return <div hidden={!visible}>
    {receipt ? <p role="status">{t.sent} · {receipt}</p> : !complete ? <p>{t.incomplete}</p> : <>
    {!shown ? <p role="status">{failure === "unavailable" ? t.error : t.loading}</p> : !shown.covered ? <p>{t.missing}</p> : <>
      <p role="status">{t.manual}</p>
      <p>{quote.mode === "mobile" ? t.mobile : t.shop}</p>
      {shown.slots.length > 0 && <label>{t.slot}
        <select value={time} onChange={event => setTiming({ key: quoteKey, slot: event.target.value })}>
          <option value="">{t.any}</option>
          {shown.slots.map(slot => <option key={slot} value={slot}>{new Intl.DateTimeFormat(locale, {
            dateStyle: "medium", timeStyle: "short", timeZone: "America/New_York",
          }).format(new Date(slot))}</option>)}
        </select>
      </label>}
    </>}
    </>}
    <div hidden={!canSend}>
      {siteKey ? <>
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setCaptchaReady(true)} onError={() => setWidgetNeedsRetry(true)} />
        <QuoteForm submitQuote={submit} submitDisabled={!token} verification={<>
          {consentNotice && <label><input type="checkbox" checked={optedIn} onChange={e => setMarketing(e.target.checked ? noticeKey : "")} />
            {consentNotice[locale]}</label>}
          <div ref={widgetHost} />
          {!token && <p role="status">{t.challenge}</p>}
          {widgetNeedsRetry && <button className="tint-text-action" type="button" onClick={() => {
            setWidgetNeedsRetry(false);
            if (widgetId.current) widgetApi()?.reset(widgetId.current);
            else if (widgetApi()) setCaptchaReady(true);
            else {
              const script = document.createElement("script");
              script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
              script.async = true;
              script.onload = () => setCaptchaReady(true);
              script.onerror = () => { script.remove(); setWidgetNeedsRetry(true); };
              document.head.append(script);
            }
          }}>{locale === "es" ? "Reintentar verificación" : "Retry verification"}</button>}
        </>} />
      </> : null}
    </div>
    {visible && complete && shown?.covered && !receipt && !siteKey && <p>{t.configured}</p>}
    {failure && <p role="alert">{failure === "slot_changed" || failure === "refresh_quote" ? t.conflict : failure === "challenge" ? t.challenge : t.error}</p>}
    {!shown && failure === "unavailable" && <button type="button" onClick={() => { setFailure(""); setReload(n => n + 1); }}>{t.retry}</button>}
  </div>;
}
