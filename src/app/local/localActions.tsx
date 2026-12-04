"use client";

import Link from "next/link";
import { businessContact } from "@/businessContact";
import { trackContact } from "@/utils/analytics";
import { readCampaignTracking } from "@/utils/campaignTracking";
import type { LocalLocale } from "./localPages";

export function LocalActions({ locale }: { locale: LocalLocale }) {
  const es = locale === "es";
  return (
    <div className="local-actions">
      <a className="home-button home-button-primary" href="#quote">{es ? "Solicitar cotización" : "Request a quote"}</a>
      <Link className="home-button home-button-ghost" href="/#configure" onClick={() => readCampaignTracking()}>
        {es ? "Ver configurador 3D" : "Open 3D configurator"}
      </Link>
      <a href={businessContact.phone.href} onClick={() => trackContact("phone", "local_hero", businessContact.phone.href)}>{es ? "Llamar" : "Call"}</a>
      <a href={businessContact.whatsapp.href} onClick={() => trackContact("whatsapp", "local_hero", businessContact.whatsapp.href)}>WhatsApp</a>
    </div>
  );
}
