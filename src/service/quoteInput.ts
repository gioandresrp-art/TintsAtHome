import { availablePanes, bodyTypes, tintPreferences, type BodyType, type Pane, type ShadeChoice } from "@/components/vehicleStudio/options";
import type { QuoteFormValues } from "@/types/globalTypes";
import { marketingNoticePattern } from "@/service/marketingNotice";

export const films = ["Ceramic", "Ultra Ceramic", "Advice requested"] as const;
export const installationModes = ["Mobile", "Shop"] as const;

export type QuoteConfiguration = {
  body: BodyType;
  year: string;
  make: string;
  model: string;
  glass: Partial<Record<Pane, ShadeChoice>>;
  film: typeof films[number] | null;
  installation: typeof installationModes[number] | null;
  zip: string;
};

const services = ["Automotive Tinting", "Residential Tinting", "Commercial Tinting", "Paint Protection Film", "Ceramic Coating", "Car Wash"];
const detailing = ["---", "Express Clean", "Pro Shine", "Elite Detailing"];
const choices: ShadeChoice[] = ["advice", "pending", "none", ...tintPreferences.map(({ value }) => value)];

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function line(value: unknown, limit: number, optional = false): string | null {
  if (typeof value !== "string" || value.length > limit || /[\x00-\x1f\x7f]/.test(value)) return null;
  const trimmed = value.trim();
  return trimmed || optional ? trimmed : null;
}

function configuration(value: unknown): QuoteConfiguration | undefined | null {
  if (value === undefined) return undefined;
  const data = record(value);
  if (!data) return null;
  const body = bodyTypes.find(item => item === data.body);
  const year = line(data.year, 4, true), make = line(data.make, 60, true), model = line(data.model, 60, true);
  const zip = line(data.zip, 5, true);
  const glass = record(data.glass);
  const film = data.film === null ? null : films.find(item => item === data.film);
  const installation = data.installation === null ? null : installationModes.find(item => item === data.installation);
  if (!body || year === null || make === null || model === null || zip === null || !glass ||
    film === undefined || installation === undefined || (zip && !/^\d{5}$/.test(zip)) ||
    (year && (!/^\d{4}$/.test(year) || +year < 1900 || +year > new Date().getUTCFullYear() + 2))) return null;
  const supported = availablePanes(body);
  if (Object.entries(glass).some(([key, choice]) => !supported.some(pane => pane === key) || !choices.some(item => item === choice))) return null;
  return { body, year, make, model, glass: Object.fromEntries(supported.filter(pane => pane in glass).map(pane => [pane, glass[pane]])), film, installation, zip };
}

export type ValidQuote = {
  contact: QuoteFormValues; vehicle?: QuoteConfiguration;
  requestId: string; turnstile: string; language: "es" | "en"; tracking: Record<string, string>; zip: string;
  /** Version of the promotional notice the visitor accepted; null when they did not opt in (the default). */
  marketingNotice: string | null;
};
const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const trackingKeys = ["ref", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

export function validateQuote(value: unknown): ValidQuote | null {
  const data = record(value);
  const base = data && validateContact(data);
  if (!data || !base) return null;
  if (base.vehicle && base.contact.tintingService !== "Automotive Tinting") return null;
  const requestId = typeof data.requestId === "string" && requestIdPattern.test(data.requestId) ? data.requestId.toLowerCase() : null;
  const turnstile = line(data.turnstile, 2048, true);
  const language = data.language === "en" ? "en" : data.language === "es" || data.language === undefined ? "es" : null;
  const source = data.tracking === undefined ? {} : record(data.tracking);
  const zip = data.zip === undefined ? "" : line(data.zip, 5, true);
  // Optional promotional consent: absent means no. When present it must be an explicit opt-in with a known notice version.
  const optIn = data.marketing === undefined ? null : record(data.marketing);
  const marketingNotice = optIn && optIn.optIn === true && typeof optIn.notice === "string" && marketingNoticePattern.test(optIn.notice)
    ? optIn.notice : null;
  if (data.marketing !== undefined && !marketingNotice) return null;
  if (!requestId || turnstile === null || !language || !source || zip === null || (zip && !/^[0-9]{5}$/.test(zip))) return null;
  // Only known campaign parameters with plain values; anything else is dropped, never forwarded.
  const tracking = Object.fromEntries(trackingKeys.flatMap(key => {
    const entry = line(source[key], 120, true);
    return entry && /^[\p{L}\p{N} _.:+/-]+$/u.test(entry) ? [[key, entry]] : [];
  }));
  return { ...base, requestId, turnstile, language, tracking, zip: base.vehicle?.zip || zip, marketingNotice };
}

function validateContact(data: Record<string, unknown>): { contact: QuoteFormValues; vehicle?: QuoteConfiguration } | null {
  const contact = record(data.contact);
  if (!contact || data.website !== "") return null;
  const firstName = line(contact.firstName, 80), lastName = line(contact.lastName, 80);
  const email = line(contact.email, 254), phone = line(contact.phone, 35);
  const tintingService = services.find(item => item === contact.tintingService);
  const detailingService = detailing.find(item => item === contact.detailingService);
  const message = contact.message;
  const vehicle = configuration(data.vehicle);
  if (!firstName || !lastName || !email || !phone || !tintingService || !detailingService || vehicle === null ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email) ||
    !/^[0-9+(). -]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, "")) ||
    typeof message !== "string" || message.length > 2000 || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(message)) return null;
  return { contact: { firstName, lastName, email: email.toLowerCase(), phone, tintingService, detailingService, message: message.trim() }, vehicle };
}
