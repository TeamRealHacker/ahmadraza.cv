import { createHash, randomBytes } from "node:crypto";
import { readBoard } from "@/lib/board";
import { getStore } from "@/lib/storage";

import { REACTIONS } from "@/data/reaction-set";
export { REACTIONS };
const KEYS = new Set<string>(REACTIONS.map((r) => r.key));

/** Pages (not Life posts) that carry reactions. */
export const PAGE_TARGETS = new Set(["about"]);

export type Counts = Record<string, Record<string, number>>;
export type Mine = Record<string, string[]>;

export const VISITOR_COOKIE = "ar_v";

export function readVisitorId(req: Request): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === VISITOR_COOKIE) {
      const id = decodeURIComponent(v.join("="));
      return /^[a-f0-9]{32}$/.test(id) ? id : null;
    }
  }
  return null;
}

export function newVisitorId() {
  return randomBytes(16).toString("hex");
}

export function visitorCookie(id: string, secure: boolean) {
  return `${VISITOR_COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure ? "; Secure" : ""}`;
}

/** Stored voter = salted hash of the anonymous cookie id. */
export function voterHash(id: string) {
  const salt = process.env.REACTION_SALT || "ahmadraza.cv/reactions/v1";
  return createHash("sha256").update(`${salt}:${id}`).digest("hex").slice(0, 32);
}

/* ---- abuse guards (per server instance; D1 primary key enforces one-per-voter) ---- */
type Bucket = { n: number; reset: number; voters: Set<string> };
const buckets = new Map<string, Bucket>();
const WINDOW = 10 * 60 * 1000;
const MAX_WRITES = 60; // per IP per 10 min
const MAX_VOTERS = 6; // distinct cookie ids per IP per 10 min (stops cookie-clearing spam)

export function clientIp(req: Request) {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export function allow(ip: string, voter: string): boolean {
  const now = Date.now();
  if (buckets.size > 5000) for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  let b = buckets.get(ip);
  if (!b || b.reset < now) {
    b = { n: 0, reset: now + WINDOW, voters: new Set() };
    buckets.set(ip, b);
  }
  if (b.n >= MAX_WRITES) return false;
  if (!b.voters.has(voter) && b.voters.size >= MAX_VOTERS) return false;
  b.n++;
  b.voters.add(voter);
  return true;
}

export const validKey = (k: string) => KEYS.has(k);

export async function validTarget(target: string): Promise<boolean> {
  if (PAGE_TARGETS.has(target)) return true;
  if (!/^[a-z0-9]{1,40}$/i.test(target)) return false;
  return (await readBoard()).posts.some((p) => p.id === target);
}

/** Counts per target (plus legacy anonymous counts from the old Life wall) and this voter's picks. */
export async function summary(targets: string[], voter: string | null): Promise<{ counts: Counts; mine: Mine }> {
  const store = await getStore();
  const rows = await store.reactionRows(targets);
  const counts: Counts = {};
  const mine: Mine = {};
  for (const t of targets) { counts[t] = {}; mine[t] = []; }
  const board = await readBoard();
  for (const t of targets) {
    const legacy = board.counts[t];
    if (!legacy) continue;
    for (const [k, n] of Object.entries(legacy)) if (KEYS.has(k) && n > 0) counts[t][k] = n;
  }
  for (const r of rows) {
    if (!counts[r.target]) continue;
    counts[r.target][r.emoji] = (counts[r.target][r.emoji] ?? 0) + 1;
    if (voter && r.voter === voter) mine[r.target].push(r.emoji);
  }
  return { counts, mine };
}
