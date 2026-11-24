import { NextResponse } from "next/server";
import {
  allow, clientIp, newVisitorId, readVisitorId, summary, validKey, validTarget, visitorCookie, voterHash,
} from "@/lib/reactions";
import { getStore } from "@/lib/storage";

export const dynamic = "force-dynamic";

const isSecure = (req: Request) =>
  new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";

function withCookie(res: NextResponse, req: Request, id: string, fresh: boolean) {
  if (fresh) res.headers.append("Set-Cookie", visitorCookie(id, isSecure(req)));
  res.headers.set("Cache-Control", "no-store");
  return res;
}

/** GET /api/react?t=about,p123 → { counts, mine } */
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("t") ?? "";
  const targets = [...new Set(raw.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 60);
  const existing = readVisitorId(req);
  const id = existing ?? newVisitorId();
  const data = await summary(targets, voterHash(id));
  return withCookie(NextResponse.json(data), req, id, !existing);
}

/** POST { target, key, on } — one reaction of each kind per visitor per target. */
export async function POST(req: Request) {
  if (req.headers.get("origin") && new URL(req.headers.get("origin")!).host !== new URL(req.url).host) {
    return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  }
  let body: { target?: unknown; key?: unknown; on?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const target = String(body.target ?? "");
  const key = String(body.key ?? "");
  const on = body.on === true;
  if (!validKey(key) || !(await validTarget(target))) {
    return NextResponse.json({ error: "Invalid reaction" }, { status: 400 });
  }
  const existing = readVisitorId(req);
  const id = existing ?? newVisitorId();
  const voter = voterHash(id);
  if (!allow(clientIp(req), voter)) {
    return NextResponse.json({ error: "Slow down a little" }, { status: 429 });
  }
  await (await getStore()).setReaction(target, key, voter, on);
  const data = await summary([target], voter);
  return withCookie(NextResponse.json(data), req, id, !existing);
}
