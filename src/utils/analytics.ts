/**
 * The only place the site writes to the GTM dataLayer.
 * Events carry no personal data: names, emails, phone numbers, ZIP codes and comments never reach this file.
 * Every parameter must be listed in `allowed`, and its value is reduced to a short string, number or boolean.
 */

type Value = string | number | boolean;
type Params = Record<string, Value | undefined>;

const allowed = new Set([
  "event_id", "transaction_id", "lead_type", "quote_flow", "service_type", "form_locale",
  "vehicle_body", "glass_count", "film_selected", "installation_type",
  "click_location", "contact_method", "social_type", "social_target", "location",
  "error_type", "challenge_error", "consent_analytics", "consent_ads",
  "quote_step", "previous_step", "confirmation_ms",
]);
const references = /^TAH-[2-9A-HJ-NP-Z]{6}$/; // the format the database generates

function clean(params: Params) {
  const result: Record<string, Value> = {};
  for (const [key, value] of Object.entries(params)) {
    if (!allowed.has(key) || value === undefined) continue;
    result[key] = typeof value === "string" ? value.slice(0, 100) : value;
  }
  return result;
}

export function track(event: string, params: Params = {}) {
  if (typeof window === "undefined") return;
  (window.dataLayer ??= []).push({ event, ...clean(params) });
}

/** Once per browser tab session: the in-memory set covers a blocked sessionStorage. */
const sent = new Set<string>();
function firstTime(key: string) {
  if (sent.has(key)) return false;
  sent.add(key);
  try {
    const stored: string[] = JSON.parse(sessionStorage.getItem("tah-events") ?? "[]");
    if (stored.includes(key)) return false;
    sessionStorage.setItem("tah-events", JSON.stringify([...stored, key].slice(-50)));
  } catch { /* storage unavailable: the in-memory set still prevents repeats in this page */ }
  return true;
}

export function trackOnce(key: string, event: string, params: Params = {}) {
  if (typeof window !== "undefined" && firstTime(key)) track(event, params);
}

/**
 * The conversion. Call it only with the reference the server returned after the database accepted the request.
 * The reference is the stable ID: GA4 transaction_id, Google Ads transaction ID and Meta event ID,
 * so a retry, a double click or a reload never counts the same request twice.
 * `generate_lead` feeds GA4; `lead_form_success` keeps the existing Ads and Meta tags working.
 */
export function trackLead(reference: string, params: { lead_type: "vehicle" | "service"; service_type: string; quote_flow: string; form_locale: string }) {
  if (!references.test(reference)) return;
  const shared = { event_id: reference, transaction_id: reference, ...params };
  if (!firstTime(`lead:${reference}`)) return;
  track("generate_lead", shared);
  track("lead_form_success", shared);
}

const networks: [RegExp, string][] = [
  [/instagram\.com/i, "instagram"], [/facebook\.com|fb\.com/i, "facebook"], [/tiktok\.com/i, "tiktok"],
  [/youtube\.com|youtu\.be/i, "youtube"], [/google\.[a-z.]+\/maps|maps\.app\.goo\.gl/i, "google_maps"],
];
export const socialType = (target: string) => networks.find(([pattern]) => pattern.test(target))?.[1] ?? "other";

/** Click on a business channel: always the business's own number, address or profile, never the visitor's. */
export function trackContact(method: "phone" | "whatsapp" | "email" | "social" | "location", where: string, target?: string) {
  const event = `${method}_click`;
  if (method === "social") track(event, { contact_method: method, click_location: where, social_type: target ? socialType(target) : undefined, social_target: target });
  else if (method === "location") track(event, { contact_method: method, click_location: where, location: target });
  else track(event, { contact_method: method, click_location: where });
}
