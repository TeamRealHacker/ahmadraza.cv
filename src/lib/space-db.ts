/**
 * Server-only data layer for /space and the cookieless visitor counter.
 *
 * Every table here is created lazily (CREATE TABLE IF NOT EXISTS) the first
 * time it is needed, so a fresh deployment self-initialises. Nothing in this
 * file holds a credential: PINs and passwords are stored only as PBKDF2
 * hashes, and server secrets (salts, the session-signing key) are generated
 * at random on first use and kept in the D1 `meta` table.
 */
import { getD1, type D1Client } from "@/lib/storage";
import { site } from "@/data/site";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS space_auth (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     pin_hash TEXT NOT NULL, pin_salt TEXT NOT NULL,
     pass_hash TEXT NOT NULL, pass_salt TEXT NOT NULL,
     iterations INTEGER NOT NULL, updated_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS space_sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS space_attempts (scope TEXT PRIMARY KEY, fails INTEGER NOT NULL, first_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS space_items (
     id TEXT PRIMARY KEY, kind TEXT NOT NULL,
     x REAL NOT NULL, y REAL NOT NULL, w REAL NOT NULL, h REAL NOT NULL,
     z INTEGER NOT NULL DEFAULT 0, payload TEXT NOT NULL, updated_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS space_links (
     id TEXT PRIMARY KEY, position INTEGER NOT NULL, label TEXT NOT NULL, sub TEXT NOT NULL,
     href TEXT NOT NULL, kind TEXT NOT NULL, updated_at INTEGER NOT NULL
   )`,
];

let ready: Promise<D1Client | null> | undefined;

/** D1 with the /space tables in place, or null when no D1 is configured (local dev). */
export function spaceDb(): Promise<D1Client | null> {
  ready ??= (async () => {
    const db = await getD1();
    if (!db) return null;
    for (const sql of SCHEMA) await db.exec(sql);
    return db;
  })().catch((e) => { ready = undefined; throw e; });
  return ready;
}

/* ------------------------------------------------------------ crypto */
const enc = new TextEncoder();

export function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let out = "";
  for (const b of bytes) out += b.toString(16).padStart(2, "0");
  return out;
}

export function randomHex(bytes = 32): string {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return toHex(a);
}

export async function sha256(text: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

/** Workers caps PBKDF2 at 100k iterations; this is that ceiling. */
export const PBKDF2_ITERATIONS = 100_000;

export async function pbkdf2(secret: string, saltHex: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
  const salt = new Uint8Array(saltHex.match(/../g)!.map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return toHex(bits);
}

/** Constant-time compare of two hex strings. */
export function hexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ------------------------------------------------------------ meta / server secrets */
/** A random server secret, generated once and stored in D1 (never in the repo). */
export async function serverSecret(name: string): Promise<string | null> {
  const db = await spaceDb().catch(() => null);
  if (!db) return null;
  await db.exec(`INSERT OR IGNORE INTO meta (k, v) VALUES (?, ?)`, [name, randomHex(32)]);
  const rows = await db.query<{ v: string }>(`SELECT v FROM meta WHERE k = ? LIMIT 1`, [name]);
  return rows[0]?.v ?? null;
}

/* ------------------------------------------------------------ auth */
export type SpaceAuth = { pin_hash: string; pin_salt: string; pass_hash: string; pass_salt: string; iterations: number };

export async function readAuth(db: D1Client): Promise<SpaceAuth | null> {
  const rows = await db.query<SpaceAuth>(`SELECT pin_hash, pin_salt, pass_hash, pass_salt, iterations FROM space_auth WHERE id = 1`);
  return rows[0] ?? null;
}

export async function writeAuth(db: D1Client, pin: string, pass: string): Promise<void> {
  const pinSalt = randomHex(16);
  const passSalt = randomHex(16);
  const [pinHash, passHash] = await Promise.all([pbkdf2(pin, pinSalt), pbkdf2(pass, passSalt)]);
  await db.exec(
    `INSERT INTO space_auth (id, pin_hash, pin_salt, pass_hash, pass_salt, iterations, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET pin_hash = excluded.pin_hash, pin_salt = excluded.pin_salt,
       pass_hash = excluded.pass_hash, pass_salt = excluded.pass_salt,
       iterations = excluded.iterations, updated_at = excluded.updated_at`,
    [pinHash, pinSalt, passHash, passSalt, PBKDF2_ITERATIONS, new Date().toISOString()],
  );
  /* a new PIN/password signs every device out */
  await db.exec(`DELETE FROM space_sessions`);
}

export async function checkAuth(auth: SpaceAuth, pin: string, pass: string): Promise<boolean> {
  const [p, w] = await Promise.all([pbkdf2(pin, auth.pin_salt, auth.iterations), pbkdf2(pass, auth.pass_salt, auth.iterations)]);
  /* evaluate both before combining so timing does not reveal which one failed */
  const pinOk = hexEqual(p, auth.pin_hash);
  const passOk = hexEqual(w, auth.pass_hash);
  return pinOk && passOk;
}

/* ------------------------------------------------------------ sessions */
export const SPACE_COOKIE = "ar_space";
export const SPACE_SESSION_SECONDS = 12 * 60 * 60;

export function spaceCookie(token: string, maxAge = SPACE_SESSION_SECONDS): string {
  return `${SPACE_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

export async function createSession(db: D1Client): Promise<string> {
  const token = randomHex(32);
  const now = Date.now();
  await db.exec(`INSERT INTO space_sessions (token_hash, expires_at) VALUES (?, ?)`, [await sha256(token), now + SPACE_SESSION_SECONDS * 1000]);
  await db.exec(`DELETE FROM space_sessions WHERE expires_at < ?`, [now]);
  return token;
}

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=");
  }
  return null;
}

/** True when the request carries a live /space session. */
export async function hasSpaceSession(req: Request, db?: D1Client | null): Promise<boolean> {
  const token = readCookie(req, SPACE_COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return false;
  const conn = db ?? (await spaceDb().catch(() => null));
  if (!conn) return false;
  const rows = await conn.query<{ expires_at: number }>(
    `SELECT expires_at FROM space_sessions WHERE token_hash = ? LIMIT 1`, [await sha256(token)],
  );
  return Boolean(rows[0] && Number(rows[0].expires_at) > Date.now());
}

export async function endSession(req: Request, db: D1Client): Promise<void> {
  const token = readCookie(req, SPACE_COOKIE);
  if (token) await db.exec(`DELETE FROM space_sessions WHERE token_hash = ?`, [await sha256(token)]);
}

/* ------------------------------------------------------------ rate limit */
const PER_IP_MAX = 5;
const GLOBAL_MAX = 25;
const WINDOW_MS = 15 * 60 * 1000;

export function clientIp(req: Request): string {
  return req.headers.get("cf-connecting-ip")
    ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim()
    ?? req.headers.get("x-real-ip")
    ?? "unknown";
}

async function attemptRow(db: D1Client, scope: string) {
  const rows = await db.query<{ fails: number; first_at: number }>(`SELECT fails, first_at FROM space_attempts WHERE scope = ?`, [scope]);
  const row = rows[0];
  if (!row) return null;
  if (Date.now() - Number(row.first_at) > WINDOW_MS) {
    await db.exec(`DELETE FROM space_attempts WHERE scope = ?`, [scope]);
    return null;
  }
  return row;
}

/** Seconds until the caller may try again, or 0 when allowed. */
export async function lockedFor(db: D1Client, ipScope: string): Promise<number> {
  const [ip, all] = await Promise.all([attemptRow(db, ipScope), attemptRow(db, "global")]);
  const wait = (row: { fails: number; first_at: number } | null, max: number) =>
    row && row.fails >= max ? Math.ceil((Number(row.first_at) + WINDOW_MS - Date.now()) / 1000) : 0;
  return Math.max(wait(ip, PER_IP_MAX), wait(all, GLOBAL_MAX));
}

export async function recordFailure(db: D1Client, ipScope: string): Promise<number> {
  const now = Date.now();
  for (const scope of [ipScope, "global"]) {
    await db.exec(
      `INSERT INTO space_attempts (scope, fails, first_at) VALUES (?, 1, ?)
       ON CONFLICT(scope) DO UPDATE SET fails = fails + 1`,
      [scope, now],
    );
  }
  const row = await attemptRow(db, ipScope);
  return Math.max(0, PER_IP_MAX - Number(row?.fails ?? 0));
}

export async function clearFailures(db: D1Client, ipScope: string): Promise<void> {
  await db.exec(`DELETE FROM space_attempts WHERE scope = ?`, [ipScope]);
}

export async function ipScope(req: Request): Promise<string> {
  const salt = (await serverSecret("attempt_salt")) ?? "";
  return `ip:${(await sha256(`${salt}|${clientIp(req)}`)).slice(0, 32)}`;
}

/* ------------------------------------------------------------ canvas items */
export const ITEM_KINDS = ["image", "note", "sticky", "link"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export type SpaceItem = {
  id: string;
  kind: ItemKind;
  x: number; y: number; w: number; h: number; z: number;
  /** image: { key, mime, width, height, alt? } · note/sticky: { text, color? } · link: { url, title, description, site, favicon?, imageKey? } */
  data: Record<string, unknown>;
  updatedAt: number;
};

type ItemRow = { id: string; kind: string; x: number; y: number; w: number; h: number; z: number; payload: string; updated_at: number };

function rowToItem(r: ItemRow): SpaceItem {
  let data: Record<string, unknown> = {};
  try { data = JSON.parse(r.payload) as Record<string, unknown>; } catch {}
  return { id: r.id, kind: r.kind as ItemKind, x: Number(r.x), y: Number(r.y), w: Number(r.w), h: Number(r.h), z: Number(r.z), data, updatedAt: Number(r.updated_at) };
}

export async function listItems(db: D1Client): Promise<SpaceItem[]> {
  const rows = await db.query<ItemRow>(`SELECT id, kind, x, y, w, h, z, payload, updated_at FROM space_items ORDER BY z ASC, updated_at ASC`);
  return rows.map(rowToItem);
}

export async function getItem(db: D1Client, id: string): Promise<SpaceItem | null> {
  const rows = await db.query<ItemRow>(`SELECT id, kind, x, y, w, h, z, payload, updated_at FROM space_items WHERE id = ?`, [id]);
  return rows[0] ? rowToItem(rows[0]) : null;
}

export async function putItem(db: D1Client, it: SpaceItem): Promise<void> {
  await db.exec(
    `INSERT INTO space_items (id, kind, x, y, w, h, z, payload, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET x = excluded.x, y = excluded.y, w = excluded.w, h = excluded.h,
       z = excluded.z, payload = excluded.payload, updated_at = excluded.updated_at`,
    [it.id, it.kind, it.x, it.y, it.w, it.h, it.z, JSON.stringify(it.data), it.updatedAt],
  );
}

export async function deleteItem(db: D1Client, id: string): Promise<SpaceItem | null> {
  const it = await getItem(db, id);
  if (it) await db.exec(`DELETE FROM space_items WHERE id = ?`, [id]);
  return it;
}

/* ------------------------------------------------------------ links wallet */
export type LinkKind = "github" | "linkedin" | "youtube" | "mail" | "project" | "profile" | "link";
export type SpaceLink = { id: string; label: string; sub: string; href: string; kind: LinkKind; position: number };

export const LINK_KINDS: LinkKind[] = ["github", "linkedin", "youtube", "mail", "project", "profile", "link"];

function hostPath(href: string): string {
  if (href.startsWith("mailto:")) return href.slice(7);
  try {
    const u = new URL(href);
    return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}`;
  } catch {
    return href;
  }
}

/** First-run seed: the profiles already on the site plus the live projects. */
export function seedLinks(projects: { title: string; href: string; tagline: string; confidential?: boolean }[]): Omit<SpaceLink, "id" | "position">[] {
  const kindOf = (label: string): LinkKind =>
    label === "GitHub" ? "github" : label === "LinkedIn" ? "linkedin" : label === "YouTube" ? "youtube" : label === "Email" ? "mail" : "profile";
  const out: Omit<SpaceLink, "id" | "position">[] = site.socials.map((s) => ({
    label: s.label, sub: hostPath(s.href), href: s.href, kind: kindOf(s.label),
  }));
  out.push({ label: "Team RealHackers", sub: hostPath(site.org.url), href: site.org.url, kind: "link" });
  out.push({ label: "Team RealHackers on GitHub", sub: "github.com/TeamRealHacker", href: "https://github.com/TeamRealHacker", kind: "github" });
  for (const p of projects) {
    if (p.confidential || !/^https?:\/\//.test(p.href)) continue;
    out.push({ label: p.title, sub: p.tagline, href: p.href, kind: "project" });
  }
  const seen = new Set<string>();
  return out.filter((l) => (seen.has(l.href) ? false : (seen.add(l.href), true)));
}

export async function listLinks(db: D1Client, seed: () => Omit<SpaceLink, "id" | "position">[]): Promise<SpaceLink[]> {
  const read = () => db.query<SpaceLink>(`SELECT id, label, sub, href, kind, position FROM space_links ORDER BY position ASC, updated_at ASC`);
  const rows = await read();
  if (rows.length) return rows;
  /* seed once; afterwards an empty wallet stays empty if he removes everything */
  const seeded = await db.query<{ v: string }>(`SELECT v FROM meta WHERE k = 'links_seeded'`);
  if (seeded.length) return [];
  const now = Date.now();
  const list = seed();
  for (let i = 0; i < list.length; i++) {
    const l = list[i];
    await db.exec(
      `INSERT OR IGNORE INTO space_links (id, position, label, sub, href, kind, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [randomHex(8), i, l.label, l.sub, l.href, l.kind, now],
    );
  }
  await db.exec(`INSERT OR IGNORE INTO meta (k, v) VALUES ('links_seeded', ?)`, [new Date().toISOString()]);
  return read();
}

export function cleanLink(input: Record<string, unknown>): Omit<SpaceLink, "id" | "position"> | null {
  const label = String(input.label ?? "").trim().slice(0, 60);
  let href = String(input.href ?? "").trim().slice(0, 500);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(href)) href = `mailto:${href}`;
  else if (href && !/^(https?:|mailto:)/i.test(href)) href = `https://${href}`;
  if (!label || !href) return null;
  if (href.startsWith("mailto:")) {
    if (!/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/.test(href)) return null;
  } else {
    try {
      const u = new URL(href);
      if (u.protocol !== "https:" && u.protocol !== "http:") return null;
      href = u.toString();
    } catch {
      return null;
    }
  }
  const kind = LINK_KINDS.includes(input.kind as LinkKind) ? (input.kind as LinkKind) : "link";
  const sub = String(input.sub ?? "").trim().slice(0, 90) || hostPath(href);
  return { label, sub, href, kind };
}

export async function addLink(db: D1Client, l: Omit<SpaceLink, "id" | "position">): Promise<void> {
  const rows = await db.query<{ m: number | null }>(`SELECT MAX(position) AS m FROM space_links`);
  const pos = Number(rows[0]?.m ?? -1) + 1;
  await db.exec(
    `INSERT INTO space_links (id, position, label, sub, href, kind, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [randomHex(8), pos, l.label, l.sub, l.href, l.kind, Date.now()],
  );
}

export async function updateLink(db: D1Client, id: string, l: Omit<SpaceLink, "id" | "position">): Promise<void> {
  await db.exec(`UPDATE space_links SET label = ?, sub = ?, href = ?, kind = ?, updated_at = ? WHERE id = ?`, [l.label, l.sub, l.href, l.kind, Date.now(), id]);
}

export async function removeLink(db: D1Client, id: string): Promise<void> {
  await db.exec(`DELETE FROM space_links WHERE id = ?`, [id]);
}

export async function reorderLinks(db: D1Client, ids: string[]): Promise<void> {
  for (let i = 0; i < ids.length; i++) {
    await db.exec(`UPDATE space_links SET position = ? WHERE id = ?`, [i, ids[i]]);
  }
}

/* ------------------------------------------------------------ one-time setup link */
/**
 * Bootstrap for first-run setup when the owner can't reach /admin: a random
 * token whose SHA-256 (plus expiry) sits in `meta` under `setup_token`. The
 * link carries the token in the x-space-setup header; it works once, then is
 * deleted the moment a PIN + password are saved.
 */
export async function validSetupToken(req: Request, db: D1Client): Promise<boolean> {
  const raw = req.headers.get("x-space-setup") ?? "";
  if (!/^[a-f0-9]{32,128}$/.test(raw)) return false;
  const rows = await db.query<{ v: string }>(`SELECT v FROM meta WHERE k = 'setup_token' LIMIT 1`);
  const stored = rows[0]?.v;
  if (!stored) return false;
  const [hash, exp] = stored.split("|");
  if (!hash || !exp || Date.now() > Number(exp)) return false;
  return hexEqual(await sha256(raw), hash);
}

export async function clearSetupToken(db: D1Client): Promise<void> {
  await db.exec(`DELETE FROM meta WHERE k = 'setup_token'`);
}
