"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import WhatsApp from "@mui/icons-material/WhatsApp";
import { businessContact } from "@/businessContact";
import { track } from "@/utils/analytics";

type Locale = "en" | "es";
type Api = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
type Status = "idle" | "loading" | "ready" | "failed";

const siteKey = process.env.NEXT_PUBLIC_TINTS_TURNSTILE_SITE_KEY?.trim() ?? "";
const QuoteDemoContext = createContext(false);
export function QuoteDemoProvider({ demo, children }: { demo: boolean; children: ReactNode }) {
  return <QuoteDemoContext.Provider value={demo}>{children}</QuoteDemoContext.Provider>;
}
const scriptUrl = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
export const turnstileAction = "web_quote";
const api = () => (window as Window & { turnstile?: Api }).turnstile;

let loader: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (api()) return Promise.resolve();
  loader ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { script.remove(); loader = null; reject(new Error("turnstile_script")); };
    document.head.append(script);
  });
  return loader;
}

const copy = {
  es: { checking: "Verificando que eres una persona…", failed: "No pudimos completar la verificación de seguridad.",
    demo: "Entorno de demostración. Puedes revisar tu configuración, pero aquí no se envían cotizaciones.",
    retry: "Reintentar verificación", fallback: "O escríbenos por WhatsApp", missing: "La verificación de seguridad no está disponible." },
  en: { checking: "Checking that you're a person…", failed: "We couldn't complete the security check.",
    demo: "Demo environment. You can review your configuration, but quote requests are disabled here.",
    retry: "Retry verification", fallback: "Or message us on WhatsApp", missing: "The security check is unavailable." },
};

/**
 * Cloudflare Turnstile, rendered only while a request can be sent.
 * Interaction-only appearance keeps the approved design: most visitors never see a widget.
 * Error 600010 and other client failures are retried by Cloudflare first, then offered as a manual retry with a WhatsApp fallback.
 */
export function useTurnstile(locale: Locale, active: boolean) {
  const demo = useContext(QuoteDemoContext);
  const host = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (demo || !active || !siteKey || !host.current) return;
    let cancelled = false;
    setStatus("loading");
    loadScript().then(() => {
      const turnstile = api();
      if (cancelled || !turnstile || !host.current) return;
      widget.current = turnstile.render(host.current, {
        sitekey: siteKey, action: turnstileAction, language: locale, appearance: "interaction-only",
        retry: "auto", "retry-interval": 4000, "refresh-expired": "auto", "refresh-timeout": "auto",
        callback: (value: string) => { setToken(value); setStatus("ready"); },
        "expired-callback": () => setToken(""),
        "timeout-callback": () => setToken(""),
        // Returning true tells Turnstile the error was handled; it keeps retrying on its own when it can.
        "error-callback": (code: string) => {
          setToken(""); setStatus("failed");
          track("lead_challenge_error", { challenge_error: String(code).slice(0, 6) });
          return true;
        },
      });
    }).catch(() => { if (!cancelled) setStatus("failed"); });
    return () => {
      cancelled = true;
      if (widget.current) api()?.remove(widget.current);
      widget.current = undefined;
      setToken("");
    };
  }, [active, locale, attempt, demo]);

  /** A token is single use: after any answer from the server that consumed it, ask for a new one. */
  const reset = useCallback(() => {
    setToken("");
    if (widget.current && api()) api()!.reset(widget.current);
    else setAttempt(value => value + 1);
  }, []);

  const t = copy[locale];
  const element = !active ? null : demo ? <p className="quote-challenge-status" role="status">{t.demo}</p> : <div className="quote-challenge">
    <div ref={host} />
    {!siteKey ? <p role="status">{t.missing}</p>
      : status === "failed" ? <div className="quote-challenge-failed" role="alert">
        <p>{t.failed}</p>
        <button type="button" className="quote-review-edit" onClick={() => { setStatus("loading"); reset(); }}>{t.retry}</button>
        <a href={businessContact.whatsapp.href} target="_blank" rel="noopener noreferrer"><WhatsApp fontSize="small" aria-hidden="true" />{t.fallback}</a>
      </div>
      : !token ? <p className="quote-challenge-status" role="status">{t.checking}</p> : null}
  </div>;

  return { token: demo ? "" : token, reset, element, enabled: !demo && Boolean(siteKey) };
}
