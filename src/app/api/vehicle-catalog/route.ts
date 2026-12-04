import { unstable_cache } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import type { BodyType } from "@/components/vehicleStudio/options";

const vpic = "https://vpic.nhtsa.dot.gov/api/vehicles";
const products = "https://api.nhtsa.gov/products/vehicle/makes";
const fold = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "");

type Upstream = {
  Results?: Record<string, unknown>[];
  results?: Record<string, unknown>[];
};

async function rows(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(4800), cache: "no-store" });
  if (!response.ok) throw new Error("NHTSA request failed");
  const data: Upstream = await response.json();
  const result = data.Results ?? data.results;
  if (!Array.isArray(result)) throw new Error("Invalid NHTSA response");
  return result;
}

function names(values: unknown[]) {
  return [...new Set(values.flatMap(value => typeof value === "string" && value.trim() ? [value.trim()] : []))]
    .sort((a, b) => a.localeCompare(b));
}

// vPIC has make/year model lookup, but no complete make list for one year.
// NHTSA's year-indexed products endpoint supplies suggestions; manual entry covers its gaps.
const makesForYear = unstable_cache(async (year: string) => {
  const data = await rows(`${products}?modelYear=${year}&issueType=r`);
  return names(data.map(row => row.make ?? row.Make));
}, ["tints-nhtsa-year-makes-v1"], { revalidate: 86400 });

const modelsForMake = unstable_cache(async (year: string, make: string) => {
  const data = await rows(`${vpic}/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${year}?format=json`);
  return names(data.filter(row => typeof row.Make_Name === "string" && fold(row.Make_Name) === fold(make))
    .map(row => row.Model_Name));
}, ["tints-vpic-year-models-v1"], { revalidate: 86400 });

function classify(description: string): BodyType | null {
  const matches: BodyType[] = [];
  if (/\bSEDAN\b/i.test(description)) matches.push("sedan");
  if (/\b(SUV|SPORT UTILITY(?: VEHICLE)?)\b/i.test(description)) matches.push("suv");
  if (/\b(P\/U|PICK[ -]?UP)\b/i.test(description)) matches.push("pickup");
  return matches.length === 1 ? matches[0] : null;
}

const bodyForModel = unstable_cache(async (year: string, make: string, model: string) => {
  const query = new URLSearchParams({ year, make, model, format: "json" });
  const data = await rows(`${vpic}/GetCanadianVehicleSpecifications/?${query}`);
  const evidence: (BodyType | null)[] = [];
  for (const row of data) {
    if (!Array.isArray(row.Specs)) continue;
    const spec = Object.fromEntries(row.Specs.filter(item => typeof item?.Name === "string" && typeof item?.Value === "string")
      .map(item => [item.Name.toUpperCase(), item.Value.trim()])) as Record<string, string>;
    if (!spec.MAKE || !spec.MODEL || fold(spec.MAKE) !== fold(make) || ![year, year.slice(-2)].includes(spec.MYR)) continue;
    const publishedModel = spec.MODEL.toUpperCase();
    const exact = model.toUpperCase();
    if (publishedModel !== exact && !publishedModel.startsWith(exact + " ")) continue;
    evidence.push(classify(`${spec["BODY TYPE"] ?? ""} ${spec.MODEL}`));
  }
  const [first] = evidence;
  return first && evidence.every(value => value === first) ? first : null;
}, ["tints-vpic-explicit-body-v1"], { revalidate: 86400 });

const validName = (text: string) => /^(?=.*[\p{L}0-9])[\p{L}0-9 &.'+()-]{1,60}$/u.test(text);

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const kind = query.get("kind");
  const year = query.get("year") ?? "";
  const make = (query.get("make") ?? "").trim().toUpperCase();
  const model = (query.get("model") ?? "").trim().toUpperCase();
  if (!/^\d{4}$/.test(year) || +year < 1981 || +year > new Date().getUTCFullYear() + 2
    || (kind !== "makes" && kind !== "models" && kind !== "body")
    || (kind !== "makes" && !validName(make)) || (kind === "body" && !validName(model))) {
    return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  }
  try {
    const headers = { "Cache-Control": "public, max-age=3600, s-maxage=86400" };
    if (kind === "makes") return NextResponse.json({ options: await makesForYear(year) }, { headers });
    if (kind === "models") return NextResponse.json({ options: await modelsForMake(year, make) }, { headers });
    return NextResponse.json({ body: await bodyForModel(year, make, model) }, { headers });
  } catch {
    return NextResponse.json({ error: "catalog_unavailable" }, { status: 503 });
  }
}
