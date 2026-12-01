import { cleanLink, removeLink, updateLink } from "@/lib/space-db";
import { json, requireSpace } from "@/lib/space-api";
import { walletLinks } from "@/lib/space-links";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };
const ID = /^[0-9a-f]{16}$/;

export async function PATCH(req: Request, { params }: Ctx) {
  const gate = await requireSpace(req, true);
  if ("res" in gate) return gate.res;
  const { id } = await params;
  if (!ID.test(id)) return json({ error: "Bad id" }, 400);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const link = cleanLink(body);
  if (!link) return json({ error: "A name and a valid web address or email are needed." }, 400);
  await updateLink(gate.db, id, link);
  return json({ links: await walletLinks(gate.db) });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const gate = await requireSpace(req, true);
  if ("res" in gate) return gate.res;
  const { id } = await params;
  if (!ID.test(id)) return json({ error: "Bad id" }, 400);
  await removeLink(gate.db, id);
  return json({ links: await walletLinks(gate.db) });
}
