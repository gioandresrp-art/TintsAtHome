import { canonical } from "../siteSeo";
import type { Metadata } from "next";
import { LegalDocument } from "@/components/legalDocument";
import { refundTerms } from "@/constants";
import { getPreferences } from "../preferences";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getPreferences();
  return { alternates: canonical("/refund-policy"), description: locale === "es" ? "Consulta las condiciones para solicitar un reembolso a Tints At Home." : "Review the terms for requesting a refund from Tints At Home.", title: locale === "es" ? "Política de reembolsos | Tints At Home"
    : "Refund policy | Tints At Home" };
}
export default function Page() {
  return <LegalDocument kind="refund" sections={refundTerms} />;
}
