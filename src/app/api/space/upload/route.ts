import { putItem, type SpaceItem } from "@/lib/space-db";
import { clampNum, json, MAX_IMAGE_BYTES, newId, requireSpace, storeImage } from "@/lib/space-api";
import { fitCard, imageSize } from "@/lib/image-size";

export const dynamic = "force-dynamic";

/** Upload one image (already resized/compressed in the browser) → R2 + a canvas item. */
export async function POST(req: Request) {
  const gate = await requireSpace(req, true);
  if ("res" in gate) return gate.res;
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_IMAGE_BYTES + 64 * 1024) return json({ error: "Images are limited to 5 MB" }, 413);

  let form: FormData;
  try { form = await req.formData(); } catch { return json({ error: "Expected a form upload" }, 400); }
  const file = form.get("file");
  if (!file || typeof file === "string") return json({ error: "No file" }, 400);
  const bytes = new Uint8Array(await (file as Blob).arrayBuffer());
  const stored = await storeImage(bytes, "img");
  if ("error" in stored) return json({ error: stored.error }, stored.status);

  const size = imageSize(bytes);
  const card = fitCard(size?.width, size?.height);
  const id = String(form.get("id") ?? "");
  const name = String((file as File).name ?? "").slice(0, 120);
  const item: SpaceItem = {
    id: /^[0-9a-f]{20}$/.test(id) ? id : newId(),
    kind: "image",
    x: clampNum(form.get("x"), -100000, 100000, 0) - card.w / 2,
    y: clampNum(form.get("y"), -100000, 100000, 0) - card.h / 2,
    w: card.w,
    h: card.h,
    z: Math.round(clampNum(form.get("z"), 0, 1e12, Date.now() / 1000)),
    data: { key: stored.key, mime: stored.mime, width: size?.width ?? null, height: size?.height ?? null, name, bytes: bytes.byteLength },
    updatedAt: Date.now(),
  };
  await putItem(gate.db, item);
  return json({ item }, 201);
}
