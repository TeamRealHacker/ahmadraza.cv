import { addLink, cleanLink, reorderLinks } from "@/lib/space-db";
import { db, json, requireSpace } from "@/lib/space-api";
import { walletLinks } from "@/lib/space-links";

export const dynamic = "force-dynamic";

/** Public: the links wallet shown on /space. */
export async function GET() {
  return json({ links: await walletLinks(await db()) });
}

/** Owner: add a link. */
export async function POST(req: Request) {
  const gate = await requireSpace(req, true);
  if ("res" in gate) return gate.res;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const link = cleanLink(body);
  if (!link) return json({ error: "A name and a valid web address or email are needed." }, 400);
  await addLink(gate.db, link);
  return json({ links: await walletLinks(gate.db) }, 201);
}

/** Owner: reorder — body { ids: string[] } in the new order. */
export async function PUT(req: Request) {
  const gate = await requireSpace(req, true);
  if ("res" in gate) return gate.res;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const ids = Array.isArray(body.ids) ? body.ids.filter((v): v is string => typeof v === "string" && /^[0-9a-f]{16}$/.test(v)).slice(0, 200) : [];
  await reorderLinks(gate.db, ids);
  return json({ links: await walletLinks(gate.db) });
}
