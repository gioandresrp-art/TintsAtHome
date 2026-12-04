import ServiceDetails from "@/components/serviceDetails/conditionalServiceRender/page";
import { ContactUs } from "@/blocks/contactUs";
import { FloatingButton } from "@/components/floatingButton";
import { servicesArray, carWashIncludes, quoteServiceBySlug } from "@/constants";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FilmComparison } from "@/components/filmComparison";
import { notFound } from "next/navigation";
import { getPreferences } from "../../preferences";
import english from "@/locales/en.json";
import spanish from "@/locales/es.json";
import { canonical, siteOrigin } from "../../siteSeo";
import { localPages, localPath, localSlugs } from "../../local/localPages";
import { miamiContent } from "../miamiContent";
import { propertyQuotePrompt, serviceFaq, serviceInstallation } from "../serviceFacts";

type Props = {
  params: Promise<{ slug: string }>;
};

const findService = (slug: string) => slug === "carwash"
  ? carWashIncludes
  : servicesArray.find(service => service.service === slug);
const detailingTitle = { es: "Detallado automotriz", en: "Auto detailing" };
const hasKey = <T extends object>(object: T, key: string): key is keyof T & string =>
  Object.prototype.hasOwnProperty.call(object, key);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug }, { locale }] = await Promise.all([params, getPreferences()]);
  const service = findService(slug);
  if (!service) notFound();
  const messages: Record<string, string> = locale === "es" ? { ...english, ...spanish } : english;
  const descriptionKey = service.description || service.benefits[0]?.description;
  const title = slug === "carwash" ? detailingTitle[locale] : messages[service.title];
  const localTitle = slug !== "automotive-tinting" && hasKey(miamiContent, slug) ? miamiContent[slug][locale].title : title;
  return {
    alternates: canonical(`/services/${slug}`),
    title: `${localTitle} | Tints At Home`,
    ...(descriptionKey && { description: messages[descriptionKey] }),
  };
}

export default async function ServicePage({ params }: Props) {
  const [{ slug }, { locale }] = await Promise.all([params, getPreferences()]);
  const service = findService(slug);
  if (!service) notFound();
  const messages: Record<string, string> = locale === "es" ? { ...english, ...spanish } : english;
  const es = locale === "es";
  const isTint = slug === "automotive-tinting";
  const miami = hasKey(miamiContent, slug) ? miamiContent[slug] : undefined;
  const installation = hasKey(serviceInstallation, slug) ? serviceInstallation[slug][locale] : undefined;
  const faqs = hasKey(serviceFaq, slug) ? serviceFaq[slug][locale] : undefined;
  const title = slug === "carwash" ? detailingTitle[locale] : messages[service.title];
  const kind = slug === "residential-tinting" || slug === "commercial-tinting" ? "architecture"
    : slug === "paint-protection-film" || slug === "ceramic-coating" ? "finish" : "vehicle";
  return <main className={"editorial-service editorial-service--" + kind}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "Service", name: title,
      url: canonical(`/services/${slug}`).canonical, provider: { "@id": `${siteOrigin}/#organization`, "@type": "Organization", name: "Tints At Home" },
      ...(installation && { areaServed: (isTint ? ["Miami", "Orlando"] : ["Miami"]).map(name => ({ "@type": "City", name })) }),
    }).replace(/</g, "\\u003c") }} />
    <FloatingButton />
    <section className="editorial-shell editorial-service-hero">
      <div><p className="editorial-kicker">Tints At Home</p>
        <h1 className="editorial-title">{title}</h1>
        {installation && <p>{installation}</p>}
        <p className="editorial-lead">{messages[service.description || service.benefits[0]?.description]}</p>
        <Link className="home-button home-button-primary" href={isTint ? "/#configure" : "#contact"}>
          {isTint ? (es ? "Configurar en 3D" : "Configure in 3D") : (es ? "Solicitar cotización" : "Request a quote")}
        </Link>
      </div>
      <div className="editorial-service-media">{service.media ? <video src={service.media} poster={service.image} controls playsInline preload="none" className="h-full w-full object-cover" /> : <Image src={service.image} alt={messages[service.title]} fill sizes="(max-width: 680px) 92vw, 50vw" priority />}</div>
    </section>
    <ServiceDetails />
    {miami && <section className="editorial-shell editorial-service-benefits">
      <h2>{miami[locale].title}</h2>
      <p className="editorial-lead">{miami[locale].body}</p>
      <Link className="home-button home-button-primary" href={isTint ? "/#configure" : "#contact"}>{miami[locale].next}</Link>
      <h3>{es ? "Servicios relacionados" : "Related services"}</h3>
      <ul>
        {miami.related.map(related => {
          const service = findService(related);
          return service && <li key={related}><Link href={`/services/${related}`}>{messages[service.title]}</Link></li>;
        })}
        <li><Link href={localPath(locale, "mobile-window-tinting-miami")}>{localPages["mobile-window-tinting-miami"][locale].title}</Link></li>
      </ul>
    </section>}
    {isTint && <section className="editorial-shell editorial-service-benefits">
      <h2>{es ? "Películas publicadas" : "Published films"}</h2>
      <FilmComparison locale={locale} />
      <h2>{es ? "Polarizado por zona" : "Window tinting by area"}</h2>
      <ul>{localSlugs.map(area => <li key={area}><Link href={localPath(locale, area)}>{localPages[area][locale].title}</Link></li>)}</ul>
    </section>}
    {faqs && <section className="editorial-shell editorial-service-benefits" aria-labelledby="service-faq">
      <h2 id="service-faq">{es ? "Preguntas frecuentes" : "Frequently asked questions"}</h2>
      <dl className="pr-12 sm:pr-0">{faqs.map(([question, answer]) => <div key={question} className="py-3">
        <dt className="font-semibold">{question}</dt><dd>{answer}</dd>
      </div>)}</dl>
    </section>}
    <ContactUs quoteService={quoteServiceBySlug[slug]} quoteHref={isTint ? "/#configure" : undefined}
      messageHint={kind === "architecture" ? propertyQuotePrompt[locale] : undefined} />
  </main>;
}
