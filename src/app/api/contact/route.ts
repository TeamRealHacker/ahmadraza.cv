import { NextResponse } from "next/server";
import { autoReplyEmail, notifyEmail } from "@/lib/contact-email";
import { ContactSchema, fieldErrors, MAX_BODY_BYTES, rateLimit, sameOrigin, turnstileOk } from "@/lib/contact-guard";

/**
 * POST /api/contact — contact form → email (Resend REST API, plain fetch).
 * Env: RESEND_API_KEY (required), CONTACT_TO (default ahmadrazapoor00@gmail.com),
 * CONTACT_FROM (default "Ahmad Raza <hello@ahmadraza.cv>", domain verified in Resend).
 * The visitor gets a branded auto-reply (reply_to → CONTACT_TO) unless the
 * sender is on resend.dev, which can only mail the account owner. Works on Vercel and OpenNext/Cloudflare.
 * Guard rails (src/lib/contact-guard.ts): same-origin, JSON only, 16 KB body cap,
 * zod schema, honeypot + minimum fill time, optional Turnstile, D1 rate limit.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const DEFAULT_TO = "ahmadrazapoor00@gmail.com";
const DEFAULT_FROM = "Ahmad Raza <hello@ahmadraza.cv>";
/* a human needs a few seconds to fill the form; faster than this is a bot */
const MIN_FILL_MS = 2500;

const json = (body: Record<string, unknown>, status = 200, extra: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { ...NO_STORE, ...extra } });

async function send(key: string, payload: Record<string, unknown>) {
  return fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function POST(req: Request) {
  /* 1. cheap request checks before reading anything */
  if (!sameOrigin(req)) return json({ ok: false, error: "Cross-site requests are not allowed." }, 403);
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) {
    return json({ ok: false, error: "Invalid request." }, 415);
  }
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json({ ok: false, error: "That message is too long." }, 413);

  let raw: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return json({ ok: false, error: "That message is too long." }, 413);
    raw = JSON.parse(text);
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  /* 2. schema (zod): types, lengths, email shape, control characters */
  const parsed = ContactSchema.safeParse(raw);
  if (!parsed.success) {
    const fields = fieldErrors(parsed.error);
    return json({ ok: false, error: "Please check the form.", fields }, 400);
  }
  const { name, email, message, company, website, t, turnstile } = parsed.data;

  /* 3. bots: honeypot filled or submitted impossibly fast → pretend success */
  if (company?.trim() || website?.trim()) return json({ ok: true });
  if (typeof t === "number" && t < MIN_FILL_MS) return json({ ok: true });

  /* 4. optional Cloudflare Turnstile (only when TURNSTILE_SECRET_KEY is set) */
  if (!(await turnstileOk(turnstile, req))) {
    return json({ ok: false, error: "Please complete the check and try again." }, 400);
  }

  /* 5. rate limit: 3 / 10 min per IP, 30 / 10 min overall (D1-backed on Cloudflare) */
  let wait = 0;
  try { wait = await rateLimit(req); } catch { wait = 0; }
  if (wait > 0) {
    return json({ ok: false, error: "Too many messages — please try again in a few minutes." }, 429, { "Retry-After": String(wait) });
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    return json({ ok: false, code: "not_configured", error: `Email isn't configured yet — please write to hello@ahmadraza.cv directly.` }, 503);
  }
  const to = process.env.CONTACT_TO || DEFAULT_TO;
  const from = process.env.CONTACT_FROM || DEFAULT_FROM;

  const mail = notifyEmail({ name, email, message });
  try {
    const res = await send(key, { from, to: [to], reply_to: email, subject: mail.subject, html: mail.html, text: mail.text, attachments: mail.attachments });
    if (!res.ok) {
      console.error("contact: send failed", res.status);
      return json({ ok: false, error: "Couldn't send right now — please try again, or email hello@ahmadraza.cv." }, 502);
    }
  } catch {
    return json({ ok: false, error: "Couldn't send right now — please try again, or email hello@ahmadraza.cv." }, 502);
  }

  /* Auto-reply only from a verified own domain (resend.dev can't send to visitors). */
  const fromDomain = /@([^>\s]+)>?\s*$/.exec(from)?.[1]?.toLowerCase() ?? "";
  if (fromDomain && !fromDomain.endsWith("resend.dev")) {
    const reply = autoReplyEmail({ name, email, message });
    try {
      await send(key, { from, to: [email], reply_to: to, subject: reply.subject, html: reply.html, text: reply.text, attachments: reply.attachments });
    } catch {
      /* the notification went out; a failed courtesy reply is not an error for the visitor */
    }
  }

  return json({ ok: true });
}
