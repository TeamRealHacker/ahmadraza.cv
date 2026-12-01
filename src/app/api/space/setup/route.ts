import { isAdminRequest } from "@/lib/admin-session";
import { clearSetupToken, createSession, readAuth, spaceCookie, validSetupToken, writeAuth } from "@/lib/space-db";
import { db, json, sameOrigin } from "@/lib/space-api";

export const dynamic = "force-dynamic";

const PIN_RE = /^\d{4,8}$/;

/**
 * Set (first run) or reset the canvas PIN + password. Only works while the
 * owner is signed in to /admin (the HttpOnly admin session cookie), so nobody
 * else can claim the canvas. Nothing is ever hardcoded: only PBKDF2 hashes of
 * what he types are stored. Resetting signs out every other device.
 */
export async function POST(req: Request) {
  const conn = await db();
  if (!conn) return json({ error: "Storage is not configured" }, 503);
  if (!sameOrigin(req)) return json({ error: "Bad origin" }, 403);
  const viaLink = await validSetupToken(req, conn);
  if (!viaLink && !(await isAdminRequest(req))) return json({ error: "Sign in to /admin first, then come back." }, 401);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request" }, 400); }
  const pin = String(body.pin ?? "");
  const pass = String(body.pass ?? "");
  if (!PIN_RE.test(pin)) return json({ error: "The PIN must be 4 to 8 digits." }, 400);
  if (pass.length < 8 || pass.length > 128) return json({ error: "The password must be 8 to 128 characters." }, 400);
  if (/^(\d)\1+$/.test(pin) || "0123456789".includes(pin) || "9876543210".includes(pin)) {
    return json({ error: "Pick a PIN that isn't a simple run like 1234 or 0000." }, 400);
  }

  const existed = Boolean(await readAuth(conn));
  await writeAuth(conn, pin, pass);
  await clearSetupToken(conn);
  const token = await createSession(conn);
  const res = json({ ok: true, reset: existed });
  res.headers.set("Set-Cookie", spaceCookie(token));
  return res;
}
