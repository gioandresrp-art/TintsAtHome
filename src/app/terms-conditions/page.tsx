import { canonical } from "../siteSeo";
import type { Metadata } from "next";
import { LegalDocument } from "@/components/legalDocument";
import { legalTerms } from "@/constants";
import { getPreferences } from "../preferences";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getPreferences();
  return { alternates: canonical("/terms-conditions"), description: locale === "es" ? "Condiciones de uso de la web y los servicios de Tints At Home." : "Terms governing use of the Tints At Home website and its services.", title: locale === "es" ? "Términos y condiciones | Tints At Home"
    : "Terms and conditions | Tints At Home" };
}
export default function Page() {
  return <LegalDocument kind="terms" sections={legalTerms} />;
}
