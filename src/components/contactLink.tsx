"use client";

import type { ReactNode } from "react";
import { trackContact } from "@/utils/analytics";

/** A link to one of the business's own channels that records the click, for server components such as the footer. */
export function ContactLink({ href, method, where, children }: {
  href: string; method: Parameters<typeof trackContact>[0]; where: string; children: ReactNode;
}) {
  return <a href={href} onClick={() => trackContact(method, where, method === "social" || method === "location" ? href : undefined)}>{children}</a>;
}
