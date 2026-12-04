"use client";

import Link from "next/link";

/**
 * Promotional communications: optional, unchecked by default and independent from the cookie choices and from the quote.
 * Accepting advertising cookies never implies this consent, and leaving it unchecked never blocks a request.
 * Wording versioned in src/service/marketingNotice.ts.
 */
const copy = {
  es: {
    label: "Quiero recibir ofertas y novedades de Tints At Home por correo electrónico, mensaje de texto o WhatsApp.",
    hint: "Opcional. Tu cotización no depende de esto y puedes retirarlo cuando quieras.", policy: "Política de privacidad",
  },
  en: {
    label: "I want to receive offers and news from Tints At Home by email, text message or WhatsApp.",
    hint: "Optional. Your quote does not depend on it and you can withdraw it at any time.", policy: "Privacy policy",
  },
};

export function MarketingConsent({ locale, checked, onChange }: { locale: "es" | "en"; checked: boolean; onChange: (next: boolean) => void }) {
  const t = copy[locale];
  return <label className="marketing-consent">
    <input type="checkbox" name="marketing" checked={checked} onChange={event => onChange(event.target.checked)} />
    <span>{t.label} <small>{t.hint} <Link href="/privacy-policy">{t.policy}</Link></small></span>
  </label>;
}
