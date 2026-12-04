
"use client";
import Link from "next/link";
import { FormattedMessage, useIntl } from "react-intl";

export function LegalDocument({ kind, sections }: { kind: "refund" | "terms"; sections: readonly { title: string; description: string }[] }) {
  const { locale } = useIntl();
  const es = locale.startsWith("es");
  const title = kind === "refund" ? (es ? "Política de reembolsos" : "Refund policy")
    : (es ? "Términos y condiciones" : "Terms and conditions");
  return <main className="editorial-legal">
    <header><Link href="/" className="tint-text-action"><FormattedMessage id="legal.button" /></Link><h1 className="editorial-title">{title}</h1></header>
    {sections.map((section, index) => <section key={section.title} aria-labelledby={kind + "-" + index}>
      <h2 id={kind + "-" + index}>{index + 1}. <FormattedMessage id={section.title} /></h2>
      <p><FormattedMessage id={section.description} /></p>
    </section>)}
  </main>;
}
