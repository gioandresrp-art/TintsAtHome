import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";
import { validateQuote } from "@/service/quoteInput";
import { forwardToIntake, mockReference } from "@/service/quoteDelivery";

export const runtime = "nodejs";

const maxBytes = 12 * 1024;
// Local testing without credentials. Never honored on Vercel.
const mockDelivery = process.env.QUOTE_DELIVERY_MOCK === "1" && !process.env.VERCEL;
const mockAccepted = new Map<string, string>();

function reply(status: number, reference?: string) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (status === 429) headers.set("Retry-After", "600");
  return NextResponse.json(status === 200 && reference ? { ok: true, reference } : { ok: false }, { status, headers });
}

async function readPayload(request: NextRequest): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Empty request");
  const body = new Uint8Array(maxBytes);
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > maxBytes) {
        void reader.cancel().catch(() => {});
        throw new RangeError("Request too large");
      }
      body.set(value, size);
      size += value.length;
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body.subarray(0, size)));
}

/**
 * The single public entry point for every quote request of the website.
 * It validates the request and forwards it, server to server, to the internal app's intake,
 * which applies the rate limits, verifies Turnstile and stores the lead with its notification in one transaction.
 */
export async function POST(request: NextRequest) {
  // Preview deployments never write to the production app unless they are explicitly pointed at a test intake.
  const preview = process.env.TINTS_STAGING === "1" || process.env.VERCEL_ENV === "preview";
  if (preview && process.env.TINTS_INTAKE_ALLOW_PREVIEW !== "1") return reply(503);
  const host = request.headers.get("host");
  const origin = request.headers.get("origin");
  const protocol = process.env.VERCEL ? "https:" : request.nextUrl.protocol;
  const sameOrigin = !!host && origin === `${protocol}//${host}`;
  if (!sameOrigin || request.headers.get("sec-fetch-site") === "cross-site") return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415);
  if (Number(request.headers.get("content-length")) > maxBytes) return reply(413);
  let raw: unknown;
  try {
    raw = await readPayload(request);
  } catch (error) {
    return reply(error instanceof RangeError ? 413 : 400);
  }
  const quote = validateQuote(raw);
  if (!quote) return reply(400);

  if (mockDelivery) {
    const known = mockAccepted.get(quote.requestId);
    const reference = known ?? mockReference(quote.requestId);
    if (!known) mockAccepted.set(quote.requestId, reference);
    console.info(`[quotes:mock] ${known ? "retry of" : "accepted"} ${reference} · ${quote.contact.tintingService} · marketing ${quote.marketingNotice ?? "no"}`);
    return reply(200, reference);
  }

  const url = process.env.TINTS_INTAKE_URL?.trim(), token = process.env.TINTS_INTAKE_TOKEN?.trim();
  // The client IP comes from the hosting platform, never from a header the visitor controls.
  const ip = process.env.VERCEL ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() : "127.0.0.1";
  if (!url || !url.startsWith(process.env.VERCEL ? "https://" : "http") || !token || token.length < 32 || !ip || !isIP(ip) || !quote.turnstile)
    return reply(quote.turnstile ? 503 : 403);
  const result = await forwardToIntake({ url, token, origin: origin!, ip, quote });
  return reply(result.status, result.status === 200 ? result.reference : undefined);
}
