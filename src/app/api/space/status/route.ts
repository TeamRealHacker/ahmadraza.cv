import { isAdminRequest } from "@/lib/admin-session";
import { hasSpaceSession, readAuth, validSetupToken } from "@/lib/space-db";
import { bucket, db, json } from "@/lib/space-api";

export const dynamic = "force-dynamic";

/** Booleans only: is the canvas set up, unlocked here, and is the admin signed in (for first-run setup). */
export async function GET(req: Request) {
  const conn = await db();
  if (!conn) return json({ ready: false, configured: false, unlocked: false, admin: false, images: false });
  const [auth, unlocked, isAdmin, viaLink, r2] = await Promise.all([readAuth(conn), hasSpaceSession(req, conn), isAdminRequest(req), validSetupToken(req, conn), bucket()]);
  const admin = isAdmin || viaLink;
  return json({ ready: true, configured: Boolean(auth), unlocked, admin, images: Boolean(r2) });
}
