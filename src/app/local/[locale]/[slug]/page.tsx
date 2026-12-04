import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { QuoteForm } from "@/components/quoteForm";
import { TranslateProvider } from "@/provider/translate";
import english from "@/locales/en.json";
import spanish from "@/locales/es.json";
import { canonical, isPreview, siteOrigin } from "../../../siteSeo";
import { LocalActions } from "../../localActions";
import { localPages, localPath, localSlugs, type LocalLocale, type LocalSlug } from "../../localPages";
import styles from "./local.module.css";

type Props = { params: Promise<{ locale: string; slug: string }> };

function resolve({ locale, slug }: Awaited<Props["params"]>) {
  if ((locale !== "en" && locale !== "es") || !localSlugs.includes(slug as LocalSlug)) notFound();
  const key = slug as LocalSlug;
  const page = localPages[key];
  return { locale: locale as LocalLocale, key, page, copy: page[locale] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, key, copy } = resolve(await params);
  const en = canonical(localPath("en", key)).canonical;
  const es = canonical(localPath("es", key)).canonical;
  return {
    title: `${copy.title} | Tints At Home`,
    description: copy.intro,
    alternates: { canonical: locale === "es" ? es : en, languages: { en, es, "x-default": en } },
    ...(isPreview && { robots: { index: false, follow: false } }),
  };
}

export default async function LocalServicePage({ params }: Props) {
  const { locale, page, key, copy } = resolve(await params);
  const es = locale === "es";
  const other = es ? "en" : "es";
  const schema = {
    "@context": "https://schema.org", "@type": "Service",
    name: copy.title, serviceType: "Automotive window tinting",
    url: canonical(localPath(locale, key)).canonical,
    areaServed: { "@type": "City", name: page.city },
    provider: { "@id": `${siteOrigin}/#organization` },
  };
  return (
    <main lang={locale} className={`editorial-service ${styles.page}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <section className="editorial-shell editorial-service-hero">
        <div>
          <Link className={styles.language} href={localPath(other, key)} hrefLang={other} lang={other}>{es ? "English" : "Español"}</Link>
          <h1 className="editorial-title">{copy.title}</h1>
          <p className="editorial-lead">{copy.intro}</p>
          <LocalActions locale={locale} />
        </div>
        <div className="editorial-service-media">
          <Image src={page.image} alt={es ? "Cristales polarizados en un vehículo" : "Tinted windows on a vehicle"} fill sizes="(max-width: 760px) 92vw, 48vw" priority />
        </div>
      </section>
      <section className="editorial-shell editorial-service-benefits" aria-labelledby="local-process">
        <h2 id="local-process">{copy.heading}</h2>
        <ul>{copy.points.map(([title, body]) => <li key={title}><h3>{title}</h3><p>{body}</p></li>)}</ul>
        <h3>{copy.question}</h3><p className={styles.answer}>{copy.answer}</p>
      </section>
      <section id="quote" className={`editorial-shell ${styles.quote}`} aria-labelledby="local-quote">
        <div>
          <h2 id="local-quote">{es ? "Cotiza el polarizado de tu auto" : "Get a quote for your vehicle"}</h2>
          <p>{es ? "El código postal del lugar de instalación ayuda a asignar tu solicitud al equipo correspondiente." : "Use the installation ZIP code so we can route your request to the right team."}</p>
          <Link href="/services/automotive-tinting">{es ? "Ver el servicio de polarizado automotriz" : "Explore our automotive window tinting service"}</Link>
        </div>
        <TranslateProvider locale={locale} messages={es ? { ...english, ...spanish } : english}>
          <QuoteForm initialService="Automotive Tinting" />
        </TranslateProvider>
      </section>
    </main>
  );
}
