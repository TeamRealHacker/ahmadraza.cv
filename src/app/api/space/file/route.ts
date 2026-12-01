import { bucket, FILE_KEY, json, requireSpace } from "@/lib/space-api";

export const dynamic = "force-dynamic";

/**
 * Serves a canvas image from R2 to the unlocked owner only. The bucket has no
 * public URL; every byte goes through this session check.
 */
export async function GET(req: Request) {
  const gate = await requireSpace(req);
  if ("res" in gate) return gate.res;
  const key = new URL(req.url).searchParams.get("key") ?? "";
  if (!FILE_KEY.test(key)) return json({ error: "Bad key" }, 400);
  const r2 = await bucket();
  if (!r2) return json({ error: "Image storage is not configured" }, 503);
  const obj = await r2.get(key);
  if (!obj) return json({ error: "Not found" }, 404);
  return new Response(obj.body, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream",
      "Content-Length": String(obj.size),
      /* keys are random and never rewritten, so the browser may keep its private copy */
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
