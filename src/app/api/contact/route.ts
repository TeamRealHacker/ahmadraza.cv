import { NextResponse } from "next/server";
import { autoReplyEmail, notifyEmail } from "@/lib/contact-email";

/**
 * POST /api/contact — contact form → email (Resend REST API, plain fetch).
 * Env: RESEND_API_KEY (required), CONTACT_TO (default ahmadrazapoor00@gmail.com),
 * CONTACT_FROM (default "Ahmad Raza <hello@ahmadraza.cv>", domain verified in Resend).
 * The visitor gets a branded auto-reply (reply_to → CONTACT_TO) unless the
 * sender is on resend.dev, which can only mail the account owner. Works on Vercel and OpenNext/Cloudflare.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const DEFAULT_TO = "ahmadrazapoor00@gmail.com";
const DEFAULT_FROM = "Ahmad Raza <hello@ahmadraza.cv>";
const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i;

/* Per-IP limit: 3 messages per 10 minutes (in memory, per instance). */
const WINDOW = 10 * 60 * 1000;
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= 3) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

const json = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
const str = (v: unknown) => (typeof v === "string" ? v : "").trim();

async function send(key: string, payload: Record<string, unknown>) {
  return fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  /* Honeypot: real people never fill the hidden field. Pretend success. */
  if (str(body.company) || str(body.website)) return json({ ok: true });

  const name = str(body.name).replace(/[\r\n]+/g, " ");
  const email = str(body.email);
  const message = str(body.message).replace(/\r\n/g, "\n");
  const fields: Record<string, string> = {};
  if (name.length < 2 || name.length > 80) fields.name = "Please enter your name (2–80 characters).";
  if (email.length > 160 || !EMAIL_RE.test(email)) fields.email = "Please enter a valid email address.";
  if (message.length < 10 || message.length > 4000) fields.message = "Message should be 10–4000 characters.";
  if (Object.keys(fields).length) return json({ ok: false, error: "Please check the form.", fields }, 400);

  const ip =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  if (limited(ip)) return json({ ok: false, error: "Too many messages — please try again in a few minutes." }, 429);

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
