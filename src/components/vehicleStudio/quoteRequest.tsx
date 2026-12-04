"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import CheckRounded from "@mui/icons-material/CheckRounded";
import WhatsApp from "@mui/icons-material/WhatsApp";
import { businessContact } from "@/businessContact";
import type { QuoteConfiguration } from "@/service/quoteInput";
import { useTurnstile } from "@/components/turnstileChallenge";
import { readQuoteSession, rememberQuoteSession } from "./quoteSession";
import { track, trackContact, trackLead, trackOnce } from "@/utils/analytics";
import { MarketingConsent } from "@/components/marketingConsent";
import { marketingNoticeVersion } from "@/service/marketingNotice";

type Locale = "en" | "es";
/** `marketing`: optional promotional-communications consent, unchecked by default and never remembered between visits. */
export type ContactDraft = { firstName: string; lastName: string; email: string; phone: string; message: string; marketing: boolean };
export const emptyContact: ContactDraft = { firstName: "", lastName: "", email: "", phone: "", message: "", marketing: false };

export const contactComplete = (contact: ContactDraft) => Boolean(contact.firstName.trim() && contact.lastName.trim()) &&
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(contact.email.trim()) &&
  /^[0-9+(). -]+$/.test(contact.phone.trim()) && /^\d{7,15}$/.test(contact.phone.replace(/\D/g, ""));

const services = [
  { value: "Automotive Tinting", es: "Polarizado automotriz", en: "Automotive tint" },
  { value: "Residential Tinting", es: "Polarizado residencial", en: "Residential tint" },
  { value: "Commercial Tinting", es: "Polarizado comercial", en: "Commercial tint" },
  { value: "Paint Protection Film", es: "Protección de pintura (PPF)", en: "Paint protection film" },
  { value: "Ceramic Coating", es: "Recubrimiento cerámico", en: "Ceramic coating" },
  { value: "Car Wash", es: "Lavado y detallado", en: "Car wash & detailing" },
] as const;
export type ServiceValue = typeof services[number]["value"];

export const requestCopy = {
  es: {
    firstName: "Nombre", lastName: "Apellido", email: "Correo electrónico", phone: "Teléfono",
    comment: "Añadir un comentario (opcional)", commentLabel: "Comentario",
    contact: "Tus datos de contacto", review: "Revisar solicitud",
    reviewTitle: "Revisa tu solicitud", reviewLead: "Confirma los detalles. El equipo prepara tu cotización con esta configuración.",
    edit: "Editar", vehicle: "Vehículo", glass: "Cristales y tonalidad", film: "Película", installation: "Instalación",
    contactRow: "Contacto", notProvided: "Sin indicar", filmAdvice: "A definir con un asesor",
    missing: "Completa lo siguiente para enviar:", missingGlass: "Elige al menos un cristal", missingInstall: "Indica la instalación y un ZIP válido",
    missingContact: "Completa tus datos de contacto",
    submit: "Solicitar cotización", sending: "Enviando solicitud…",
    invalid: "Revisa tus datos de contacto e inténtalo de nuevo.",
    busy: "Recibimos varias solicitudes seguidas. Espera unos minutos o escríbenos por WhatsApp.",
    unavailable: "No pudimos enviar tu solicitud. Tus datos se conservan; inténtalo de nuevo.",
    challenge: "La verificación de seguridad expiró. Espera un momento y vuelve a enviar; tus datos se conservan.",
    doneTitle: "¡Solicitud recibida!",
    doneText: "Nuestro equipo revisará tu configuración y se pondrá en contacto contigo para preparar tu cotización personalizada.",
    reference: "Referencia", another: "Cotizar otro vehículo o servicio", home: "Volver al inicio",
    whatsapp: "¿Alguna duda? Escríbenos por WhatsApp",
    chooseService: "¿Qué quieres cotizar?", chooseLead: "Tus datos de contacto ya están guardados para esta visita.",
    using: "Te contactaremos en", change: "Cambiar", details: "Cuéntanos qué necesitas (opcional)", cancel: "Cancelar", zip: "Código postal (ZIP)",
  },
  en: {
    firstName: "First name", lastName: "Last name", email: "Email", phone: "Phone",
    comment: "Add a comment (optional)", commentLabel: "Comment",
    contact: "Your contact details", review: "Review request",
    reviewTitle: "Review your request", reviewLead: "Check the details. Our team prepares your quote from this configuration.",
    edit: "Edit", vehicle: "Vehicle", glass: "Windows and shade", film: "Film", installation: "Installation",
    contactRow: "Contact", notProvided: "Not provided", filmAdvice: "To be decided with an advisor",
    missing: "Complete the following to send:", missingGlass: "Choose at least one window", missingInstall: "Choose an installation type and a valid ZIP",
    missingContact: "Complete your contact details",
    submit: "Request My Quote", sending: "Sending request…",
    invalid: "Check your contact details and try again.",
    busy: "We received several requests in a row. Wait a few minutes or message us on WhatsApp.",
    unavailable: "We couldn't send your request. Your details are saved; please try again.",
    challenge: "The security check expired. Wait a moment and send again; your details are saved.",
    doneTitle: "Your request has been received!",
    doneText: "Our team will review your configuration and contact you with a personalized quote.",
    reference: "Reference", another: "Quote another vehicle or service", home: "Back to home",
    whatsapp: "Questions? Message us on WhatsApp",
    chooseService: "What would you like a quote for?", chooseLead: "Your contact details are kept for this visit.",
    using: "We'll contact you at", change: "Change", details: "Tell us what you need (optional)", cancel: "Cancel", zip: "ZIP code",
  },
};

export type Failure = "invalid" | "busy" | "unavailable" | "challenge";
type Payload = { contact: Omit<ContactDraft, "marketing">; marketing?: boolean; service: ServiceValue; vehicle?: QuoteConfiguration; website: string;
  locale: Locale; turnstile: string; detailingService?: string; zip?: string;
  /** Which form sent it, for analytics only: "configurator", "contact_form" or "another_service". */
  flow: string };
const trackingKeys = ["ref", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

/** Campaign parameters of the landing URL, kept for this visit only so they survive in-page navigation. */
function tracking(): Record<string, string> {
  const current = Object.fromEntries(Array.from(new URLSearchParams(window.location.search).entries())
    .filter(([key, value]) => trackingKeys.includes(key) && value.length <= 120));
  try {
    if (Object.keys(current).length) sessionStorage.setItem("tah-tracking", JSON.stringify(current));
    else return JSON.parse(sessionStorage.getItem("tah-tracking") ?? "{}");
  } catch { /* storage unavailable */ }
  return current;
}

/**
 * Sends one request at a time to /api/quotes and resolves with the server's reference only when the database accepted it.
 * The request ID stays the same while the content does not change, so a retry after a timeout never creates a second lead.
 */
export function useQuoteSubmission(onChallengeUsed?: () => void) {
  const inFlight = useRef(false);
  const attempt = useRef<{ key: string; id: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);

  const send = async ({ contact, marketing = false, service, vehicle, website, locale, turnstile, detailingService = "---", zip = "", flow }: Payload): Promise<string | null> => {
    if (inFlight.current) return null;
    inFlight.current = true;
    const startedAt = performance.now();
    setSending(true);
    setFailure(null);
    let reference: string | null = null;
    let error: Failure | "network" = "network";
    // The promotional consent travels only when given, with the version of the wording the visitor saw.
    const body = { website, vehicle, zip: vehicle ? undefined : zip, language: locale, tracking: tracking(),
      marketing: marketing ? { optIn: true, notice: marketingNoticeVersion } : undefined, contact: {
      firstName: contact.firstName.trim(), lastName: contact.lastName.trim(), email: contact.email.trim(), phone: contact.phone.trim(),
      tintingService: service, detailingService, message: contact.message.trim(),
    } };
    const key = JSON.stringify(body);
    if (attempt.current?.key !== key) attempt.current = { key, id: crypto.randomUUID() };
    try {
      const response = await fetch("/api/quotes", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(25000),
        body: JSON.stringify({ ...body, requestId: attempt.current.id, turnstile }),
      });
      const result: { ok?: boolean; reference?: unknown } | null = await response.json().catch(() => null);
      if (response.ok && result?.ok === true && typeof result.reference === "string") {
        reference = result.reference;
        attempt.current = null;
      } else {
        error = response.status === 400 ? "invalid" : response.status === 429 ? "busy" : response.status === 403 ? "challenge" : "unavailable";
        setFailure(error);
        // The server evaluated the challenge: a rejected or changed request needs a fresh token (and, if changed, a new ID).
        if (response.status === 409) attempt.current = null;
        if ([400, 403, 409].includes(response.status)) onChallengeUsed?.();
      }
    } catch {
      // Network failure or timeout: keep the request ID and the token. Cloudflare's idempotency key accepts the same token again.
      setFailure("unavailable");
    } finally {
      inFlight.current = false;
      setSending(false);
    }
    if (reference) onChallengeUsed?.();
    // The conversion only with the reference the server returned after the database accepted the request.
    if (reference) {
      track("quote_confirmation_time", { quote_flow: flow, confirmation_ms: Math.round(performance.now() - startedAt) });
      trackLead(reference, { lead_type: vehicle ? "vehicle" : "service", service_type: service, quote_flow: flow, form_locale: locale });
    }
    else track("lead_form_error", { quote_flow: flow, error_type: error });
    return reference;
  };

  return { send, sending, failure, clearFailure: () => setFailure(null) };
}

export function ContactFields({ locale, contact, onChange, honeypot }: {
  locale: Locale; contact: ContactDraft; onChange: (next: ContactDraft) => void; honeypot: RefObject<HTMLInputElement | null>;
}) {
  const t = requestCopy[locale];
  const field = (name: Exclude<keyof ContactDraft, "marketing">) => ({
    name, value: contact[name], onChange: (event: { target: { value: string } }) => onChange({ ...contact, [name]: event.target.value }),
  });
  // data-clarity-mask: Microsoft Clarity never records what the visitor types here, whatever the project setting.
  return <fieldset className="quote-contact" data-clarity-mask="True">
    <legend>{t.contact}</legend>
    <input ref={honeypot} hidden type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" defaultValue="" />
    <div className="quote-fields">
      <label>{t.firstName}<input {...field("firstName")} required maxLength={80} autoComplete="given-name" /></label>
      <label>{t.lastName}<input {...field("lastName")} required maxLength={80} autoComplete="family-name" /></label>
      <label>{t.email}<input {...field("email")} type="email" required maxLength={254} autoComplete="email" inputMode="email" /></label>
      <label>{t.phone}<input {...field("phone")} type="tel" required maxLength={35} autoComplete="tel" inputMode="tel"
        pattern="[0-9+(). \-]{7,35}" /></label>
    </div>
    <details className="dealer-individual" open={Boolean(contact.message) || undefined}>
      <summary>{t.comment}</summary>
      <textarea {...field("message")} aria-label={t.commentLabel} rows={2} maxLength={1000} />
    </details>
    <MarketingConsent locale={locale} checked={contact.marketing} onChange={marketing => onChange({ ...contact, marketing })} />
  </fieldset>;
}

export type ReviewRow = { key: string; label: string; content: ReactNode; edit: number };

export function QuoteReview({ locale, rows, missing, failure, onEdit }: {
  locale: Locale; rows: ReviewRow[]; missing: { text: string; edit: number }[]; failure: Failure | null; onEdit: (step: number) => void;
}) {
  const t = requestCopy[locale];
  // The summary repeats the contact details: masked for Clarity like the fields themselves.
  return <section className="quote-review" aria-labelledby="quote-review-title" data-clarity-mask="True">
    <h4 id="quote-review-title">{t.reviewTitle}</h4>
    <p>{t.reviewLead}</p>
    <dl>
      {rows.map(row => <div key={row.key} className="quote-review-row">
        <dt>{row.label}</dt>
        <dd>{row.content}</dd>
        <button type="button" className="quote-review-edit" onClick={() => onEdit(row.edit)}
          aria-label={`${t.edit}: ${row.label}`}>{t.edit}</button>
      </div>)}
    </dl>
    {missing.length > 0 && <div className="quote-review-missing" role="status">
      <strong>{t.missing}</strong>
      {missing.map(item => <button type="button" key={item.text} onClick={() => onEdit(item.edit)}>{item.text}</button>)}
    </div>}
    {failure && <p className="quote-review-error" role="alert">{t[failure]}</p>}
  </section>;
}

export function QuoteConfirmation({ locale, reference, onAnother }: { locale: Locale; reference: string; onAnother: () => void }) {
  const t = requestCopy[locale];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return <section className="quote-confirmation" aria-live="polite">
    <span className="quote-confirmation-mark" aria-hidden="true"><CheckRounded /></span>
    <h4 ref={heading} tabIndex={-1}>{t.doneTitle}</h4>
    <p>{t.doneText}</p>
    <p className="quote-reference">{t.reference} <strong>{reference}</strong></p>
    <div className="quote-confirmation-actions">
      <button type="button" className="home-button home-button-primary" onClick={onAnother}>{t.another}</button>
      <a className="quote-back" href="#home">{t.home}</a>
    </div>
    <a className="quote-whatsapp" href={businessContact.whatsapp.href} target="_blank" rel="noopener noreferrer"
      onClick={() => trackContact("whatsapp", "quote_confirmation")}>
      <WhatsApp fontSize="small" aria-hidden="true" />{t.whatsapp}</a>
  </section>;
}

export function AnotherQuote({ locale, contact, onContact, onAutomotive, onCancel, onSent, zip: knownZip = "" }: {
  locale: Locale; contact: ContactDraft; onContact: (next: ContactDraft) => void; zip?: string;
  onAutomotive: () => void; onCancel: () => void; onSent: (reference: string) => void;
}) {
  const t = requestCopy[locale];
  const [service, setService] = useState<ServiceValue | null>(null);
  const [editing, setEditing] = useState(!contactComplete(contact));
  // The ZIP routes the request to the Miami or Orlando team. Optional: an unknown ZIP is reviewed by the team.
  const [zip, setZip] = useState(knownZip || readQuoteSession().zip);
  useEffect(() => { if (/^[0-9]{5}$/.test(zip)) rememberQuoteSession({ zip }); }, [zip]);
  const honeypot = useRef<HTMLInputElement>(null);
  const challenge = useTurnstile(locale, service !== null);
  const { send, sending, failure } = useQuoteSubmission(challenge.reset);

  return <section className="quote-another" aria-labelledby="quote-another-title">
    <h4 id="quote-another-title">{t.chooseService}</h4>
    {contactComplete(contact) && <p>{t.chooseLead}</p>}
    <div className="quote-service-grid" role="group" aria-label={t.chooseService}>
      {services.map(item => <button key={item.value} type="button" aria-pressed={service === item.value}
        onClick={() => {
          trackOnce("quote_start:another_service", "quote_start", { quote_flow: "another_service" });
          if (item.value === "Automotive Tinting") onAutomotive(); else setService(item.value);
        }}>{item[locale]}</button>)}
    </div>
    {service && <form className="quote-another-form" aria-busy={sending} onSubmit={async event => {
      event.preventDefault();
      const reference = await send({ contact, marketing: contact.marketing, service, website: honeypot.current?.value ?? "", locale, turnstile: challenge.token, zip,
        flow: "another_service" });
      if (reference) onSent(reference);
    }}>
      {editing ? <ContactFields locale={locale} contact={contact} onChange={onContact} honeypot={honeypot} /> : <>
        <input ref={honeypot} hidden type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" defaultValue="" />
        <p className="quote-another-contact" data-clarity-mask="True">{t.using} <strong>{contact.email}</strong> · <strong>{contact.phone}</strong>
          <button type="button" className="quote-review-edit" onClick={() => setEditing(true)}>{t.change}</button></p>
        <label className="quote-another-details" data-clarity-mask="True">{t.details}
          <textarea rows={3} maxLength={1000} value={contact.message} onChange={event => onContact({ ...contact, message: event.target.value })} />
        </label>
      </>}
      <label className="quote-another-details" data-clarity-mask="True">{t.zip}
        <input type="text" inputMode="numeric" maxLength={5} pattern="[0-9]{5}" required autoComplete="postal-code" value={zip}
          onChange={event => setZip(event.target.value.replace(/[^0-9]/g, ""))} />
      </label>
      {challenge.element}
      {failure && <p className="quote-review-error" role="alert">{t[failure]}</p>}
      <button type="submit" className="home-button home-button-primary quote-submit" disabled={sending || !challenge.token}
        aria-disabled={sending || !challenge.token}>
        {sending ? t.sending : t.submit}</button>
    </form>}
    <button type="button" className="quote-back" onClick={onCancel}>{t.cancel}</button>
  </section>;
}
