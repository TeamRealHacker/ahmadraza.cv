import { deleteItem, getItem, putItem } from "@/lib/space-db";
import { bucket, clampNum, json, requireSpace } from "@/lib/space-api";
import { cleanColor, cleanText, NOTE_MAX, STICKY_MAX } from "@/lib/space-items";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };
const ID = /^[0-9a-f]{20}$/;

/** Move / resize / restack / edit text or colour. Autosaved by the canvas. */
export async function PATCH(req: Request, { params }: Ctx) {
  const gate = await requireSpace(req, true);
  if ("res" in gate) return gate.res;
  const { id } = await params;
  if (!ID.test(id)) return json({ error: "Bad id" }, 400);
  const item = await getItem(gate.db, id);
  if (!item) return json({ error: "Not found" }, 404);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

  if ("x" in body) item.x = clampNum(body.x, -100000, 100000, item.x);
  if ("y" in body) item.y = clampNum(body.y, -100000, 100000, item.y);
  if ("w" in body) item.w = clampNum(body.w, 60, 4000, item.w);
  if ("h" in body) item.h = clampNum(body.h, 40, 4000, item.h);
  if ("z" in body) item.z = Math.round(clampNum(body.z, 0, 1e12, item.z));
  if ("text" in body && (item.kind === "note" || item.kind === "sticky")) {
    item.data = { ...item.data, text: cleanText(body.text, item.kind === "note" ? NOTE_MAX : STICKY_MAX) };
  }
  if ("color" in body && item.kind === "sticky") item.data = { ...item.data, color: cleanColor(body.color) };
  if ("title" in body && item.kind === "link") item.data = { ...item.data, title: cleanText(body.title, 200) };
  item.updatedAt = Date.now();
  await putItem(gate.db, item);
  return json({ item });
}

/** Delete an item and its stored image(s) in R2. */
export async function DELETE(req: Request, { params }: Ctx) {
  const gate = await requireSpace(req, true);
  if ("res" in gate) return gate.res;
  const { id } = await params;
  if (!ID.test(id)) return json({ error: "Bad id" }, 400);
  const item = await deleteItem(gate.db, id);
  if (!item) return json({ ok: true });
  const keys = [item.data.key, item.data.previewKey].filter((k): k is string => typeof k === "string");
  if (keys.length) {
    const r2 = await bucket();
    await r2?.delete(keys).catch(() => {});
  }
  return json({ ok: true });
}
