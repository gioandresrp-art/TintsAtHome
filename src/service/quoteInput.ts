import { availablePanes, bodyTypes, tintPreferences, type BodyType, type Pane, type ShadeChoice } from "@/components/vehicleStudio/options";
import type { QuoteFormValues } from "@/types/globalTypes";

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

export function validateQuote(value: unknown): { contact: QuoteFormValues; vehicle?: QuoteConfiguration } | null {
  const data = record(value), contact = record(data?.contact);
  if (!data || !contact || data.website !== "") return null;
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
