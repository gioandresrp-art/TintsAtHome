import ServiceDetails from "@/components/serviceDetails/conditionalServiceRender/page";
import { ContactUs } from "@/blocks/contactUs";
import { FloatingButton } from "@/components/floatingButton";
import { servicesArray, carWashIncludes, quoteServiceBySlug } from "@/constants";
import type { Metadata } from "next";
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
  const { slug } = await params;
  if (!findService(slug)) notFound();

  return (
    <>
      <FloatingButton />
      <ServiceDetails />
      <ContactUs quoteService={quoteServiceBySlug[slug]} />
    </>
  );
}
