import type { Metadata } from "next";
import { LegalDocument } from "@/components/legalDocument";
import { legalTerms } from "@/constants";
import { getPreferences } from "../preferences";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getPreferences();
  return { title: locale === "es" ? "Términos y condiciones | Tints At Home"
    : "Terms and conditions | Tints At Home" };
}
export default function Page() {
  return <LegalDocument kind="terms" sections={legalTerms} />;
}
