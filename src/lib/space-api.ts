/**
 * Shared helpers for the /api/space/* routes. Server-only.
 */
import { NextResponse } from "next/server";
import type { D1Client } from "@/lib/storage";
import { hasSpaceSession, randomHex, spaceDb } from "@/lib/space-db";

export const NO_STORE = { "Cache-Control": "no-store, private" };

export function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

/** Mutations must come from our own pages (SameSite=Strict already blocks most CSRF). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === new URL(req.url).host || new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export async function db(): Promise<D1Client | null> {
  return spaceDb().catch(() => null);
}

/**
 * Gate for every private canvas / wallet-edit route: needs D1 and a live
 * /space session, and (for writes) a same-origin request.
 */
export async function requireSpace(req: Request, write = false): Promise<{ db: D1Client } | { res: Response }> {
  const conn = await db();
  if (!conn) return { res: json({ error: "Storage is not configured" }, 503) };
  if (write && !sameOrigin(req)) return { res: json({ error: "Bad origin" }, 403) };
  if (!(await hasSpaceSession(req, conn))) return { res: json({ error: "Locked" }, 401) };
  return { db: conn };
}

export const newId = () => randomHex(10);

/* ------------------------------------------------------------ R2 */
type R2Object = { body: ReadableStream; httpMetadata?: { contentType?: string }; size: number };
type R2Bucket = {
  put(key: string, value: ArrayBuffer | Uint8Array, opts?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<R2Object | null>;
  delete(key: string | string[]): Promise<void>;
};

export async function bucket(): Promise<R2Bucket | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = await getCloudflareContext({ async: true });
    const b = (ctx.env as unknown as Record<string, unknown>)?.SPACE_BUCKET as R2Bucket | undefined;
    return b && typeof b.put === "function" ? b : null;
  } catch {
    return null;
  }
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const FILE_KEY = /^(img|pv)\/[0-9a-f]{20}\.(jpg|png|gif|webp|avif)$/;

/** Sniffs the real type from magic bytes. SVG and anything else is refused. */
export function sniffImage(bytes: Uint8Array): { mime: string; ext: string } | null {
  const b = bytes;
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { mime: "image/png", ext: "png" };
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return { mime: "image/gif", ext: "gif" };
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
  if (ascii(4, 8) === "ftyp" && /avi[fs]/.test(ascii(8, 12))) return { mime: "image/avif", ext: "avif" };
  return null;
}

/** Reads a fetch body up to `limit` bytes; null when larger. */
export async function readLimited(res: Response, limit: number): Promise<Uint8Array | null> {
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len && len > limit) return null;
  if (!res.body) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) { await reader.cancel().catch(() => {}); return null; }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.byteLength; }
  return out;
}

/** Stores image bytes in R2 under a random key; returns the key. */
export async function storeImage(bytes: Uint8Array, prefix: "img" | "pv" = "img"): Promise<{ key: string; mime: string } | { error: string; status: number }> {
  if (bytes.byteLength > MAX_IMAGE_BYTES) return { error: "Images are limited to 5 MB", status: 413 };
  const type = sniffImage(bytes);
  if (!type) return { error: "That file is not a JPEG, PNG, GIF, WebP or AVIF image", status: 415 };
  const r2 = await bucket();
  if (!r2) return { error: "Image storage is not configured", status: 503 };
  const key = `${prefix}/${newId()}.${type.ext}`;
  await r2.put(key, bytes, { httpMetadata: { contentType: type.mime } });
  return { key, mime: type.mime };
}

export function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  if (v === null || v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}
