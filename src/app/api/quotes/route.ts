import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";
import { validateQuote } from "@/service/quoteInput";

export const runtime = "nodejs";

const maxBytes = 12 * 1024;
const windowSeconds = 600;
const limitScript = `
  for i, key in ipairs(KEYS) do
    if tonumber(redis.call("GET", key) or "0") >= tonumber(ARGV[i]) then return 0 end
  end
  for _, key in ipairs(KEYS) do
    if redis.call("INCR", key) == 1 then redis.call("EXPIRE", key, ARGV[4]) end
  end
  return 1
`;

function reply(status: number, retryAfter?: number) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (retryAfter) headers.set("Retry-After", String(retryAfter));
  return NextResponse.json({ ok: status === 200 }, { status, headers });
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

export async function POST(request: NextRequest) {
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

  const key = process.env.RESEND_API_KEY?.trim(), from = process.env.RESEND_FROM_EMAIL?.trim();
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim(), redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  const hashSecret = process.env.QUOTE_HASH_SECRET?.trim();
  const ip = process.env.VERCEL ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() : "127.0.0.1";
  if (!key || !from || !redisUrl || !redisToken || !hashSecret || hashSecret.length < 32 || !ip || !isIP(ip)) return reply(503);

  const digest = (value: string) => createHmac("sha256", hashSecret).update(value).digest("hex");
  const { contact, vehicle } = quote;
  const prefix = `tints:quotes:${process.env.TINTS_STAGING === "1" || process.env.VERCEL_ENV === "preview" ? "preview" : "live"}`;
  const keys = [`${prefix}:ip:${digest(ip)}`, `${prefix}:email:${digest(contact.email)}`, `${prefix}:global`];
  try {
    const rate = await fetch(redisUrl, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(3000),
      headers: { Authorization: `Bearer ${redisToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", limitScript, keys.length, ...keys, 5, 3, 120, windowSeconds]),
    });
    if (!rate.ok) return reply(503);
    const { result } = await rate.json();
    if (result === 0) return reply(429, windowSeconds);
    if (result !== 1) return reply(503);

    const glass = Object.entries(vehicle?.glass ?? {}).map(([pane, shade]) => `  ${pane}: ${typeof shade === "number" ? `${shade}%` : shade}`);
    const details = [
      `Body: ${vehicle?.body ?? "—"}`,
      `Year: ${vehicle?.year || "—"}`, `Make: ${vehicle?.make || "—"}`, `Model: ${vehicle?.model || "—"}`,
      "Glass:", ...(glass.length ? glass : ["  —"]),
      `Film: ${vehicle?.film ?? "—"}`, `Installation: ${vehicle?.installation ?? "—"}`, `ZIP: ${vehicle?.zip || "—"}`,
    ];
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: `Bearer ${key}`, "Content-Type": "application/json",
        "Idempotency-Key": `quote/${digest(prefix + JSON.stringify(quote))}`,
      },
      body: JSON.stringify({
        from, to: ["tintsathome.miami@gmail.com"], reply_to: contact.email,
        subject: `Tints At Home quote — ${contact.tintingService}`,
        text: [
          `Name: ${contact.firstName} ${contact.lastName}`, `Email: ${contact.email}`, `Phone: ${contact.phone}`,
          `Service: ${contact.tintingService}`, `Detailing: ${contact.detailingService}`, "",
          ...details, "", "Message:", contact.message,
        ].join("\n"),
      }),
    });
    if (!response.ok) return reply(503);
    const receipt: { id?: string } = await response.json();
    return reply(receipt.id ? 200 : 503);
  } catch {
    return reply(503);
  }
}
