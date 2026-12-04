import { createHash } from "node:crypto";
import type { ValidQuote } from "@/service/quoteInput";

/**
 * Server-side client of the internal app's intake (Supabase Edge Function `web-intake`, contract v1).
 * Every website service goes through it: the lead and its notification email are committed in one database transaction,
 * so the website confirms a request only after it exists in the app. Credentials never reach the browser.
 */
const serviceCodes: Record<string, string> = {
  "Automotive Tinting": "automotive_tint", "Residential Tinting": "residential_tint", "Commercial Tinting": "commercial_tint",
  "Paint Protection Film": "paint_protection", "Ceramic Coating": "ceramic_coating", "Car Wash": "car_wash",
};

export function toIntakeLead(quote: ValidQuote) {
  const { contact, vehicle } = quote;
  const service = serviceCodes[contact.tintingService];
  const automotive = service === "automotive_tint";
  const details: Record<string, string> = {};
  if (!automotive && contact.message) details.message = contact.message.slice(0, 400);
  if (contact.detailingService !== "---") details.package = contact.detailingService;
  return {
    version: 1, service, language: quote.language, zip: quote.zip,
    source: vehicle ? "web_configurator" : "web_form",
    contact: { firstName: contact.firstName, lastName: contact.lastName, email: contact.email, phone: contact.phone,
      notes: automotive || contact.message.length > 400 ? contact.message : "" },
    ...(vehicle ? { vehicle: { body: vehicle.body, year: vehicle.year, make: vehicle.make, model: vehicle.model,
      film: vehicle.film ?? "", installation: vehicle.installation === "Mobile" ? "mobile" : vehicle.installation === "Shop" ? "shop" : null,
      glass: vehicle.glass } } : {}),
    details, tracking: quote.tracking,
    // Recorded by the app with the date, the source form and this version; omitted when the visitor did not opt in.
    ...(quote.marketingNotice ? { marketing: { optIn: true, notice: quote.marketingNotice } } : {}),
  };
}

export type IntakeResult = { status: 200; reference: string } | { status: 400 | 403 | 409 | 429 | 503 };

export async function forwardToIntake({ url, token, origin, ip, quote }: {
  url: string; token: string; origin: string; ip: string; quote: ValidQuote;
}): Promise<IntakeResult> {
  try {
    const response = await fetch(url, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json", "x-tints-intake-token": token, "x-tints-origin": origin, "x-tints-client-ip": ip },
      body: JSON.stringify({ version: 1, requestId: quote.requestId, turnstile: quote.turnstile, lead: toIntakeLead(quote) }),
    });
    const body: { reference?: unknown; error?: unknown } | null = await response.json().catch(() => null);
    if (response.status === 200 && typeof body?.reference === "string" && /^TAH-[2-9A-HJ-NP-Z]{6}$/.test(body.reference))
      return { status: 200, reference: body.reference };
    if (response.status === 400 || response.status === 409 || response.status === 429) return { status: response.status };
    // Only a failed challenge is the visitor's to fix. A rejected token or origin is a configuration problem.
    if (response.status === 403 && body?.error === "challenge_required") return { status: 403 };
    if (response.status === 401 || response.status === 403) console.error(`[quotes] intake refused the website (${response.status})`);
    return { status: 503 };
  } catch {
    return { status: 503 };
  }
}

const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
/** Local mock only: same format as the database reference, derived from the request ID. */
export function mockReference(requestId: string) {
  const digest = createHash("sha256").update(requestId).digest();
  return "TAH-" + Array.from(digest.subarray(0, 6), byte => alphabet[byte % alphabet.length]).join("");
}
