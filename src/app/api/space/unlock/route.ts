import {
  checkAuth, clearFailures, createSession, ipScope, lockedFor, readAuth, recordFailure, spaceCookie,
} from "@/lib/space-db";
import { db, json, sameOrigin } from "@/lib/space-api";

export const dynamic = "force-dynamic";

/**
 * PIN + password unlock. Rate limited in D1 (shared by every isolate):
 * 5 wrong tries per IP and 25 overall per 15 minutes.
 */
export async function POST(req: Request) {
  const conn = await db();
  if (!conn) return json({ error: "Storage is not configured" }, 503);
  if (!sameOrigin(req)) return json({ error: "Bad origin" }, 403);
  const scope = await ipScope(req);
  const wait = await lockedFor(conn, scope);
  if (wait > 0) return json({ error: "Too many tries. Wait a little and try again.", retryAfter: wait }, 429, { "Retry-After": String(wait) });

  const auth = await readAuth(conn);
  if (!auth) return json({ error: "Not set up yet" }, 409);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request" }, 400); }
  const pin = String(body.pin ?? "").slice(0, 16);
  const pass = String(body.pass ?? "").slice(0, 128);

  if (!pin || !pass || !(await checkAuth(auth, pin, pass))) {
    const left = await recordFailure(conn, scope);
    return json({ error: left > 0 ? "That PIN or password is wrong." : "Too many tries. Wait a little and try again.", left }, 401);
  }
  await clearFailures(conn, scope);
  const token = await createSession(conn);
  const res = json({ ok: true });
  res.headers.set("Set-Cookie", spaceCookie(token));
  return res;
}
