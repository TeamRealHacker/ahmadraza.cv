import { putItem, type SpaceItem } from "@/lib/space-db";
import { clampNum, json, MAX_IMAGE_BYTES, newId, readLimited, requireSpace, sniffImage, storeImage } from "@/lib/space-api";
import { fitCard, imageSize } from "@/lib/image-size";
import { cleanText } from "@/lib/space-items";

export const dynamic = "force-dynamic";

const UA = "Mozilla/5.0 (compatible; ahmadraza.cv-space/1.0; +https://ahmadraza.cv)";

/** Refuse obviously private / local targets (Workers also enforce public-only fetch). */
function publicUrl(raw: string): URL | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password) return null;
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return null;
  if (/^(10|127|0)\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) return null;
  if (h.startsWith("[") || h === "::1") return null;
  if (!h.includes(".")) return null;
  return u;
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/\s+/g, " ").trim();
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? (m[2] ?? m[3] ?? m[4] ?? null) : null;
}

/** Pulls title, description, site name, preview image and favicon from the page head. */
function parseHead(html: string, base: URL) {
  const head = html.slice(0, 300_000);
  const metas = head.match(/<meta\b[^>]*>/gi) ?? [];
  const meta = (...keys: string[]) => {
    for (const k of keys) {
      for (const tag of metas) {
        const key = (attr(tag, "property") ?? attr(tag, "name") ?? "").toLowerCase();
        if (key === k) { const c = attr(tag, "content"); if (c) return decode(c); }
      }
    }
    return null;
  };
  const titleTag = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const abs = (v: string | null) => {
    if (!v) return null;
    try { const u = new URL(v, base); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null; } catch { return null; }
  };
  let favicon: string | null = null;
  const links = head.match(/<link\b[^>]*>/gi) ?? [];
  const ranked = links
    .map((tag) => ({ rel: (attr(tag, "rel") ?? "").toLowerCase(), href: attr(tag, "href"), sizes: attr(tag, "sizes") ?? "" }))
    .filter((l) => l.href && /(^|\s)(icon|shortcut icon|apple-touch-icon)(\s|$)/.test(l.rel));
  ranked.sort((a, b) => (b.rel.includes("apple") ? 1 : 0) - (a.rel.includes("apple") ? 1 : 0) || parseInt(b.sizes) - parseInt(a.sizes));
  favicon = abs(ranked[0]?.href ? decode(ranked[0].href) : null) ?? `${base.origin}/favicon.ico`;
  return {
    title: meta("og:title", "twitter:title") ?? (titleTag ? decode(titleTag) : null),
    description: meta("og:description", "twitter:description", "description"),
    site: meta("og:site_name", "application-name"),
    image: abs(meta("og:image:secure_url", "og:image", "twitter:image", "twitter:image:src")),
    favicon,
  };
}

async function get(url: URL | string, accept: string) {
  return fetch(url, {
    headers: { "User-Agent": UA, Accept: accept, "Accept-Language": "en" },
    redirect: "follow",
    signal: AbortSignal.timeout(8000),
  });
}

/**
 * Paste or drop a URL: an image URL becomes an image (copied into R2); any
 * other page becomes a link card with title, description, favicon and a
 * preview image (also copied into R2), all fetched server-side.
 */
export async function POST(req: Request) {
  const gate = await requireSpace(req, true);
  if ("res" in gate) return gate.res;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const target = publicUrl(String(body.url ?? "").slice(0, 2000));
  if (!target) return json({ error: "That doesn't look like a public web address." }, 400);

  const cx = clampNum(body.x, -100000, 100000, 0);
  const cy = clampNum(body.y, -100000, 100000, 0);
  const z = Math.round(clampNum(body.z, 0, 1e12, Date.now() / 1000));
  const id = typeof body.id === "string" && /^[0-9a-f]{20}$/.test(body.id) ? body.id : newId();

  let res: Response;
  try {
    res = await get(target, "text/html,application/xhtml+xml,image/avif,image/webp,image/*;q=0.9,*/*;q=0.5");
  } catch {
    res = new Response(null, { status: 599 });
  }
  const type = (res.headers.get("content-type") ?? "").toLowerCase();
  const finalUrl = publicUrl(res.url || target.toString()) ?? target;

  /* 1 — the URL is an image */
  if (res.ok && type.startsWith("image/")) {
    const bytes = await readLimited(res, MAX_IMAGE_BYTES);
    if (!bytes) return json({ error: "That image is over 5 MB." }, 413);
    const stored = await storeImage(bytes, "img");
    if ("error" in stored) return json({ error: stored.error }, stored.status);
    const size = imageSize(bytes);
    const card = fitCard(size?.width, size?.height);
    const item: SpaceItem = {
      id, kind: "image", x: cx - card.w / 2, y: cy - card.h / 2, w: card.w, h: card.h, z,
      data: { key: stored.key, mime: stored.mime, width: size?.width ?? null, height: size?.height ?? null, name: finalUrl.pathname.split("/").pop()?.slice(0, 120) ?? "", source: finalUrl.toString() },
      updatedAt: Date.now(),
    };
    await putItem(gate.db, item);
    return json({ item }, 201);
  }

  /* 2 — a web page: link card */
  let meta: ReturnType<typeof parseHead> = { title: null, description: null, site: null, image: null, favicon: `${finalUrl.origin}/favicon.ico` };
  if (res.ok && (type.includes("html") || type.includes("xml") || !type)) {
    const bytes = await readLimited(res, 1_000_000).catch(() => null);
    if (bytes) meta = parseHead(new TextDecoder().decode(bytes), finalUrl);
  } else {
    await res.body?.cancel().catch(() => {});
  }

  let previewKey: string | null = null;
  const previewUrl = meta.image ? publicUrl(meta.image) : null;
  if (previewUrl) {
    try {
      const img = await get(previewUrl, "image/avif,image/webp,image/*");
      if (img.ok) {
        const bytes = await readLimited(img, 3 * 1024 * 1024);
        if (bytes && sniffImage(bytes)) {
          const stored = await storeImage(bytes, "pv");
          if (!("error" in stored)) previewKey = stored.key;
        }
      } else {
        await img.body?.cancel().catch(() => {});
      }
    } catch {}
  }

  const host = finalUrl.hostname.replace(/^www\./, "");
  const w = 320;
  const h = previewKey ? 280 : 132;
  const item: SpaceItem = {
    id, kind: "link", x: cx - w / 2, y: cy - h / 2, w, h, z,
    data: {
      url: finalUrl.toString(),
      title: cleanText(meta.title ?? host, 200),
      description: cleanText(meta.description ?? "", 300),
      site: cleanText(meta.site ?? host, 80),
      favicon: meta.favicon && publicUrl(meta.favicon) ? meta.favicon : null,
      previewKey,
    },
    updatedAt: Date.now(),
  };
  await putItem(gate.db, item);
  return json({ item }, 201);
}
