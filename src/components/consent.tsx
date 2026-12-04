"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { track } from "@/utils/analytics";
import { consentStorageKey as storageKey, consentVersion as version } from "@/utils/consentDefaults";
import { clearCampaignTracking } from "@/utils/campaignTracking";

/**
 * Consent banner for Google Consent Mode v2 (defaults: src/utils/consentDefaults.ts).
 * The browser keeps only the choice itself (localStorage "tah-consent"): no identifier.
 * Google tags send cookieless pings while denied; the Meta and Clarity tags must require consent in GTM
 * (see the GTM import notes) so they never load before the visitor accepts.
 */
type Choice = { analytics: boolean; ads: boolean };

/** GTM reads consent commands only as an `arguments` object, the shape the official gtag() snippet pushes. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._command: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}

function readChoice(): Choice | null {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    return stored?.v === version ? { analytics: Boolean(stored.analytics), ads: Boolean(stored.ads) } : null;
  } catch {
    return null;
  }
}

function apply(choice: Choice) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ v: version, ...choice }));
  } catch { /* storage unavailable: the choice applies to this page only */ }
  const ads = choice.ads ? "granted" : "denied";
  gtag("consent", "update", { analytics_storage: choice.analytics ? "granted" : "denied", ad_storage: ads, ad_user_data: ads, ad_personalization: ads });
  track("consent_update", { consent_analytics: choice.analytics, consent_ads: choice.ads });
}

const copy = {
  en: {
    title: "Your privacy choices",
    text: "We use cookies to measure visits and, if you allow it, to measure our ads on Google and Meta. Your contact details are never sent to these platforms from this site, and accepting cookies does not sign you up for promotional messages.",
    accept: "Accept all", reject: "Only necessary", settings: "Settings", save: "Save choices",
    analytics: "Analytics: visits and how the site is used (Google Analytics, Microsoft Clarity).",
    ads: "Advertising: measure and improve our ads (Google Ads, Meta).",
    necessary: "Necessary cookies keep the site and the security check working and are always on.", policy: "Privacy policy",
  },
  es: {
    title: "Tus opciones de privacidad",
    text: "Usamos cookies para medir las visitas y, si lo permites, para medir nuestros anuncios en Google y Meta. Esta web nunca envía tus datos de contacto a esas plataformas, y aceptar cookies no te suscribe a comunicaciones promocionales.",
    accept: "Aceptar todo", reject: "Solo necesarias", settings: "Configurar", save: "Guardar selección",
    analytics: "Analítica: visitas y uso del sitio (Google Analytics, Microsoft Clarity).",
    ads: "Publicidad: medir y mejorar nuestros anuncios (Google Ads, Meta).",
    necessary: "Las cookies necesarias mantienen la web y la verificación de seguridad funcionando y siempre están activas.", policy: "Política de privacidad",
  },
};

export const openConsentEvent = "tah:consent-open";

export function ConsentBanner({ locale }: { locale: "en" | "es" }) {
  const t = copy[locale];
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(false);
  const [draft, setDraft] = useState<Choice>({ analytics: false, ads: false });

  useEffect(() => {
    const show = () => { setDraft(readChoice() ?? { analytics: false, ads: false }); setDetails(true); setOpen(true); };
    if (!readChoice()) setOpen(true);
    window.addEventListener(openConsentEvent, show);
    return () => window.removeEventListener(openConsentEvent, show);
  }, []);

  if (!open) return null;
  const choose = (choice: Choice) => {
    if (!choice.ads) clearCampaignTracking();
    apply(choice);
    setOpen(false);
    setDetails(false);
  };

  return <section className="consent-banner" data-expanded={details} role="region" aria-labelledby="consent-title">
    <h2 id="consent-title">{t.title}</h2>
    <p>{t.text} <Link href="/privacy-policy" className="consent-policy">{t.policy}</Link></p>
    {details && <div className="consent-options">
      <p>{t.necessary}</p>
      <label><input type="checkbox" checked={draft.analytics} onChange={event => setDraft({ ...draft, analytics: event.target.checked })} />{t.analytics}</label>
      <label><input type="checkbox" checked={draft.ads} onChange={event => setDraft({ ...draft, ads: event.target.checked })} />{t.ads}</label>
    </div>}
    <div className="consent-actions">
      <button type="button" className="consent-secondary" onClick={() => choose({ analytics: false, ads: false })}>{t.reject}</button>
      {details
        ? <button type="button" className="consent-secondary" onClick={() => choose(draft)}>{t.save}</button>
        : <button type="button" className="consent-secondary" onClick={() => setDetails(true)}>{t.settings}</button>}
      <button type="button" className="consent-primary" onClick={() => choose({ analytics: true, ads: true })}>{t.accept}</button>
    </div>
  </section>;
}

export function ConsentLink({ label }: { label: string }) {
  return <button type="button" className="footer-consent" onClick={() => window.dispatchEvent(new Event(openConsentEvent))}>{label}</button>;
}
