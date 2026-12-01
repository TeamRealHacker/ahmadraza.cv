import { endSession, spaceCookie } from "@/lib/space-db";
import { db, json } from "@/lib/space-api";

export const dynamic = "force-dynamic";

/** Lock this device again: removes the session row and clears the cookie. */
export async function POST(req: Request) {
  const conn = await db();
  if (conn) await endSession(req, conn);
  const res = json({ ok: true });
  res.headers.set("Set-Cookie", spaceCookie("", 0));
  return res;
}
