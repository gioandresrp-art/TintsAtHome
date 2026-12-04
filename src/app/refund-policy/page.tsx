import type { Metadata } from "next";
import { LegalDocument } from "@/components/legalDocument";
import { refundTerms } from "@/constants";
import { getPreferences } from "../preferences";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getPreferences();
  return { title: locale === "es" ? "Política de reembolsos | Tints At Home"
    : "Refund policy | Tints At Home" };
}
export default function Page() {
  return <LegalDocument kind="refund" sections={refundTerms} />;
}
