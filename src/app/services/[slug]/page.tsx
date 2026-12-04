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

type Props = {
  params: Promise<{ slug: string }>;
};

const findService = (slug: string) => slug === "carwash"
  ? carWashIncludes
  : servicesArray.find(service => service.service === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug }, { locale }] = await Promise.all([params, getPreferences()]);
  const service = findService(slug);
  if (!service) notFound();
  const messages: Record<string, string> = locale === "es" ? { ...english, ...spanish } : english;
  const descriptionKey = service.description || service.benefits[0]?.description;
  return {
    title: `${messages[service.title]} | Tints At Home`,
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
  const kind = slug === "residential-tinting" || slug === "commercial-tinting" ? "architecture"
    : slug === "paint-protection-film" || slug === "ceramic-coating" ? "finish" : "vehicle";
  return <main className={"editorial-service editorial-service--" + kind}>
    <FloatingButton />
    <section className="editorial-shell editorial-service-hero">
      <div><p className="editorial-kicker">Tints At Home</p>
        <h1 className="editorial-title">{messages[service.title]}</h1>
        <p className="editorial-lead">{messages[service.description || service.benefits[0]?.description]}</p>
        <Link className="home-button home-button-primary" href={isTint ? "/#configure" : "#contact"}>
          {isTint ? (es ? "Configurar en 3D" : "Configure in 3D") : (es ? "Solicitar cotización" : "Request a quote")}
        </Link>
      </div>
      <div className="editorial-service-media">{service.media ? <video src={service.media} poster={service.image} controls playsInline preload="none" className="h-full w-full object-cover" /> : <Image src={service.image} alt={messages[service.title]} fill sizes="(max-width: 680px) 92vw, 50vw" priority />}</div>
    </section>
    <ServiceDetails />
    {isTint && <section className="editorial-shell editorial-service-benefits">
      <h2>{es ? "Películas publicadas" : "Published films"}</h2>
      <FilmComparison locale={locale} />
    </section>}
    <ContactUs quoteService={quoteServiceBySlug[slug]} quoteHref={isTint ? "/#configure" : undefined} />
  </main>;
}
