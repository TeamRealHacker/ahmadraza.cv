import { z } from "zod";
import { sha256, spaceDb } from "@/lib/space-db";

/**
 * Server-side guard rails for POST /api/contact. Nothing here needs a new
 * secret: the rate limit lives in the existing D1 `space_attempts` table
 * (scoped rows prefixed `contact:`), falling back to memory locally, and
 * Turnstile is only enforced when TURNSTILE_SECRET_KEY is set.
 */

/* ------------------------------------------------------------ schema */
const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i;
/* control chars except \n and \t — stripped before validation */
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const clean = (v: unknown) => (typeof v === "string" ? v.replace(CTRL, "").trim() : v);

export const ContactSchema = z.object({
  name: z.preprocess(
    (v) => (typeof clean(v) === "string" ? (clean(v) as string).replace(/[\r\n]+/g, " ") : v),
    z.string({ error: "Please enter your name (2–80 characters)." })
      .min(2, "Please enter your name (2–80 characters).")
      .max(80, "Please enter your name (2–80 characters)."),
  ),
  email: z.preprocess(
    clean,
    z.string({ error: "Please enter a valid email address." })
      .max(160, "Please enter a valid email address.")
      .regex(EMAIL_RE, "Please enter a valid email address."),
  ),
  message: z.preprocess(
    (v) => (typeof clean(v) === "string" ? (clean(v) as string).replace(/\r\n/g, "\n") : v),
    z.string({ error: "Message should be 10–4000 characters." })
      .min(10, "Message should be 10–4000 characters.")
      .max(4000, "Message should be 10–4000 characters."),
  ),
  /* honeypots + timing + optional Turnstile token: all optional, never echoed */
  company: z.string().max(200).optional(),
  website: z.string().max(200).optional(),
  t: z.number().int().nonnegative().max(86_400_000).optional(),
  turnstile: z.string().max(2048).optional(),
});

export type ContactInput = z.infer<typeof ContactSchema>;

export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const k = String(issue.path[0] ?? "form");
    if (!out[k] && (k === "name" || k === "email" || k === "message")) out[k] = issue.message;
  }
  return out;
}

/* ------------------------------------------------------------ request checks */
export const MAX_BODY_BYTES = 16 * 1024;

/** Browsers always send Origin on a cross-site POST; reject other sites. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin fetches from old browsers / curl
  try {
    return new URL(origin).host === new URL(req.url).host || new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export function clientIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

/* ------------------------------------------------------------ rate limit */
const WINDOW_MS = 10 * 60 * 1000;
export const PER_IP = 3; // messages per IP per 10 min
export const GLOBAL = 30; // all visitors per 10 min — protects the Resend quota

const mem = new Map<string, { n: number; at: number }>();
function memHit(scope: string, max: number): boolean {
  const now = Date.now();
  if (mem.size > 5000) mem.clear();
  const row = mem.get(scope);
  if (!row || now - row.at > WINDOW_MS) { mem.set(scope, { n: 1, at: now }); return false; }
  if (row.n >= max) return true;
  row.n += 1;
  return false;
}

/**
 * Returns seconds to wait (0 = allowed) and records the attempt.
 * D1 when available (shared by every Worker isolate), memory otherwise.
 */
export async function rateLimit(req: Request): Promise<number> {
  const ipKey = `contact:${(await sha256(`contact|${clientIp(req)}`)).slice(0, 32)}`;
  const scopes: [string, number][] = [[ipKey, PER_IP], ["contact:global", GLOBAL]];
  let db = null;
  try { db = await spaceDb(); } catch { db = null; }
  if (!db) {
    for (const [s, max] of scopes) if (memHit(s, max)) return Math.ceil(WINDOW_MS / 1000);
    return 0;
  }
  const now = Date.now();
  for (const [scope, max] of scopes) {
    const rows = await db.query<{ fails: number; first_at: number }>(`SELECT fails, first_at FROM space_attempts WHERE scope = ?`, [scope]);
    const row = rows[0];
    if (row && now - Number(row.first_at) <= WINDOW_MS && Number(row.fails) >= max) {
      return Math.ceil((Number(row.first_at) + WINDOW_MS - now) / 1000);
    }
  }
  for (const [scope] of scopes) {
    await db.exec(
      `INSERT INTO space_attempts (scope, fails, first_at) VALUES (?, 1, ?)
       ON CONFLICT(scope) DO UPDATE SET
         fails = CASE WHEN ? - first_at > ? THEN 1 ELSE fails + 1 END,
         first_at = CASE WHEN ? - first_at > ? THEN ? ELSE first_at END`,
      [scope, now, now, WINDOW_MS, now, WINDOW_MS, now],
    );
  }
  return 0;
}

/* ------------------------------------------------------------ Turnstile (optional) */
/** true when no secret is configured (feature off) or the token verifies. */
export async function turnstileOk(token: string | undefined, req: Request): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: clientIp(req) });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}
