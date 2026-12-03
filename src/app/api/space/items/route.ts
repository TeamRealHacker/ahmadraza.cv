import { listItems, putItem, type SpaceItem } from "@/lib/space-db";
import { clampNum, json, newId, requireSpace } from "@/lib/space-api";
import { cleanColor, cleanText, NOTE_MAX, STICKY_MAX } from "@/lib/space-items";

export const dynamic = "force-dynamic";

/** The whole private canvas (owner only). `rev` lets other devices detect changes cheaply. */
export async function GET(req: Request) {
  const gate = await requireSpace(req);
  if ("res" in gate) return gate.res;
  const items = await listItems(gate.db);
  const rev = items.reduce((m, it) => Math.max(m, it.updatedAt), 0);
  return json({ items, rev, count: items.length });
}

/** Create a text note or a sticky note. Images go through /upload, links and image URLs through /import. */
export async function POST(req: Request) {
  const gate = await requireSpace(req, true);
  if ("res" in gate) return gate.res;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const kind = body.kind === "sticky" ? "sticky" : body.kind === "note" ? "note" : null;
  if (!kind) return json({ error: "Unknown item kind" }, 400);
  const input = (body.data ?? {}) as Record<string, unknown>;
  const data = kind === "sticky"
    ? { text: cleanText(input.text, STICKY_MAX), color: cleanColor(input.color) }
    : { text: cleanText(input.text, NOTE_MAX) };
  const item: SpaceItem = {
    id: typeof body.id === "string" && /^[0-9a-f]{20}$/.test(body.id) ? body.id : newId(),
    kind,
    x: clampNum(body.x, -100000, 100000, 0),
    y: clampNum(body.y, -100000, 100000, 0),
    w: clampNum(body.w, 80, 2000, kind === "sticky" ? 200 : 260),
    h: clampNum(body.h, 60, 2000, kind === "sticky" ? 200 : 140),
    z: Math.round(clampNum(body.z, 0, 1e9, Date.now() / 1000)),
    data,
    updatedAt: Date.now(),
  };
  await putItem(gate.db, item);
  return json({ item }, 201);
}
