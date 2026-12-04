"use client";

/**
 * Contact details and ZIP of the current visit, shared by every quote form so a visitor who quotes another service
 * does not type them again. Memory only: nothing is written to cookies or browser storage, and a reload clears it.
 * Written only from client effects and event handlers, so the server never holds a visitor's data.
 */
export type QuoteSession = { firstName: string; lastName: string; email: string; phone: string; zip: string };

const empty: QuoteSession = { firstName: "", lastName: "", email: "", phone: "", zip: "" };
let current: QuoteSession = empty;

export function readQuoteSession(): QuoteSession {
  return typeof window === "undefined" ? empty : current;
}

export function rememberQuoteSession(patch: Partial<QuoteSession>) {
  if (typeof window === "undefined") return;
  current = { ...current, ...Object.fromEntries(Object.entries(patch).filter(([, value]) => typeof value === "string")) };
}

export function knownContact() {
  const { firstName, lastName, email, phone } = readQuoteSession();
  return { firstName, lastName, email, phone };
}
