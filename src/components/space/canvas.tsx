"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { ArrowUpRight, ExpandIcon, LifeIcon, LinkIcon, LockIcon, PenIcon, ShrinkIcon, TrashIcon } from "@/components/ui-icons";
import { STICKY_COLORS, type StickyColor } from "@/lib/space-items";
import { api } from "./api";

/* ------------------------------------------------------------ types */
type Kind = "image" | "note" | "sticky" | "link";
type Item = {
  id: string;
  kind: Kind;
  x: number; y: number; w: number; h: number; z: number;
  data: Record<string, unknown>;
  updatedAt: number;
  /** client-only: preview while an upload / link fetch is in flight */
  local?: { blob?: string; busy?: boolean };
};
type Patch = Partial<Pick<Item, "x" | "y" | "w" | "h" | "z">> & { text?: string; color?: StickyColor; title?: string };
type View = { x: number; y: number; s: number };
type Save = "idle" | "saving" | "saved" | "offline" | "error";

const MIN_S = 0.15;
const MAX_S = 3;
const VIEW_KEY = "ar_space_view";
const MAX_BYTES = 5 * 1024 * 1024;
const COLOR_LABEL: Record<StickyColor, string> = {
  indigo: "Indigo", violet: "Violet", periwinkle: "Periwinkle", lavender: "Lavender", mist: "Mist", ink: "Ink",
};

const rid = () => {
  const a = new Uint8Array(10);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
};
const isUrl = (s: string) => /^https?:\/\/[^\s<>"]+$/i.test(s) && s.length < 2000;
const editable = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

/** Resize + compress in the browser so uploads stay small (GIFs keep their animation). */
async function prepareImage(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); } catch { return file; }
  const max = 2560;
  let scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const light = /^image\/(jpeg|png|webp)$/.test(file.type) && file.size <= 1.5 * 1024 * 1024;
  if (scale === 1 && light) { bmp.close(); return file; }
  const canvas = document.createElement("canvas");
  let out: Blob | null = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) break;
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const q = attempt < 2 ? 0.86 - attempt * 0.1 : 0.72;
    out = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", q));
    if (out && out.type !== "image/webp") out = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (out && out.size <= MAX_BYTES * 0.95) break;
    scale *= 0.75;
  }
  bmp.close();
  return out && out.size < file.size ? out : file;
}

/* ------------------------------------------------------------ component */
export function SpaceCanvas({ onLocked, imagesEnabled }: { onLocked: () => void; imagesEnabled: boolean }) {
  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<View>({ x: 0, y: 0, s: 1 });
  const [sel, setSel] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [save, setSave] = useState<Save>("idle");
  const [toast, setToast] = useState("");
  const [full, setFull] = useState(false);
  const [linkBox, setLinkBox] = useState(false);
  const [linkVal, setLinkVal] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const board = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const itemsRef = useRef(items);
  const viewRef = useRef(view);
  const pending = useRef(new Map<string, Patch>());
  const inflight = useRef(0);
  const flushTimer = useRef(0);
  const retryTimer = useRef(0);
  const rev = useRef(0);
  const hadView = useRef(false);
  const fitRef = useRef<() => void>(() => {});
  const fullOnce = useRef(false);
  const gesture = useRef<null | { type: "pan" | "move" | "resize" | "pinch"; id?: string; sx: number; sy: number; ox: number; oy: number; ow?: number; oh?: number; moved?: boolean; aspect?: number; d0?: number; s0?: number }>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const toastTimer = useRef(0);
  const onLockedRef = useRef(onLocked);

  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => { viewRef.current = view; }, [view]);
  useEffect(() => { onLockedRef.current = onLocked; }, [onLocked]);

  const say = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3200);
  }, []);

  /* ---------------------------------------------------------- save engine */
  const settle = useCallback(() => {
    if (inflight.current === 0 && pending.current.size === 0) setSave((s) => (s === "offline" || s === "error" ? s : "saved"));
  }, []);

  const track = useCallback(async <T,>(p: Promise<Awaited<ReturnType<typeof api<T>>>>) => {
    inflight.current += 1;
    setSave("saving");
    const res = await p;
    inflight.current -= 1;
    if (res.status === 401) { onLockedRef.current(); return res; }
    if (!res.ok) setSave(res.status === 0 ? "offline" : "error");
    else if (inflight.current === 0 && pending.current.size === 0) setSave("saved");
    return res;
  }, []);

  const flushRef = useRef<() => Promise<void>>(async () => {});
  const flush = useCallback(async () => {
    window.clearTimeout(flushTimer.current);
    const batch = Array.from(pending.current.entries());
    pending.current.clear();
    if (!batch.length) return settle();
    let failed = false;
    await Promise.all(batch.map(async ([id, patch]) => {
      const res = await track(api(`/items/${id}`, { method: "PATCH", json: patch }));
      if (!res.ok && res.status !== 404 && res.status !== 401 && res.status !== 400) {
        failed = true;
        pending.current.set(id, { ...patch, ...(pending.current.get(id) ?? {}) });
      }
    }));
    if (failed) {
      window.clearTimeout(retryTimer.current);
      retryTimer.current = window.setTimeout(() => void flushRef.current(), 4000);
    } else {
      setSave((s) => (s === "offline" || s === "error" ? "saved" : s));
      settle();
    }
  }, [settle, track]);

  useEffect(() => { flushRef.current = flush; }, [flush]);

  const patch = useCallback((id: string, p: Patch, delay = 350) => {
    setItems((list) => list.map((it) => {
      if (it.id !== id) return it;
      const { text, color, title, ...geo } = p;
      const data = { ...it.data };
      if (text !== undefined) data.text = text;
      if (color !== undefined) data.color = color;
      if (title !== undefined) data.title = title;
      return { ...it, ...geo, data };
    }));
    const local = itemsRef.current.find((it) => it.id === id)?.local?.busy;
    pending.current.set(id, { ...(pending.current.get(id) ?? {}), ...p });
    setSave("saving");
    if (local) return; /* sent once the item exists on the server */
    window.clearTimeout(flushTimer.current);
    flushTimer.current = window.setTimeout(() => void flush(), delay);
  }, [flush]);

  /* ---------------------------------------------------------- load + sync */
  const load = useCallback(async (initial = false) => {
    const res = await api<{ items: Item[]; rev: number }>("/items");
    if (res.status === 401) { onLockedRef.current(); return; }
    if (!res.ok) { if (initial) say(res.data.error ?? "Couldn't load the canvas."); return; }
    if (!initial && res.data.rev === rev.current) return;
    rev.current = res.data.rev;
    setItems((list) => {
      const locals = list.filter((it) => it.local?.busy);
      const server = res.data.items.filter((it) => !locals.some((l) => l.id === it.id));
      return [...server, ...locals];
    });
    setLoaded(true);
    if (initial) {
      setSave("saved");
      /* first visit on this device: show everything */
      if (!hadView.current && res.data.items.length) window.setTimeout(() => fitRef.current(), 30);
    }
  }, [say]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async: state is set after the fetch resolves
    void load(true);
    const tick = () => {
      if (document.hidden || inflight.current || pending.current.size || gesture.current) return;
      if (document.activeElement?.closest?.(".sp-item textarea")) return;
      void load();
    };
    const id = window.setInterval(tick, 12000);
    const onVis = () => { if (!document.hidden) tick(); };
    const onOnline = () => void flush();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    window.addEventListener("online", onOnline);
    const flushNow = flush;
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
      window.removeEventListener("online", onOnline);
      void flushNow();
    };
  }, [load, flush]);

  /* warn before leaving with unsaved changes */
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (pending.current.size || inflight.current) { e.preventDefault(); } };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, []);

  /* ---------------------------------------------------------- view */
  useEffect(() => {
    const el = board.current;
    if (!el) return;
    let v: View | null = null;
    try { v = JSON.parse(localStorage.getItem(VIEW_KEY) ?? "null") as View | null; } catch {}
    const r = el.getBoundingClientRect();
    hadView.current = Boolean(v && Number.isFinite(v.x) && Number.isFinite(v.s));
    setView(hadView.current && v ? v : { x: r.width / 2, y: r.height / 2, s: 1 });
  }, []);
  const rememberView = useCallback(() => {
    try { localStorage.setItem(VIEW_KEY, JSON.stringify(viewRef.current)); } catch {}
  }, []);

  const toWorld = useCallback((cx: number, cy: number) => {
    const r = board.current?.getBoundingClientRect();
    const v = viewRef.current;
    if (!r) return { x: 0, y: 0 };
    return { x: (cx - r.left - v.x) / v.s, y: (cy - r.top - v.y) / v.s };
  }, []);
  const center = useCallback(() => {
    const r = board.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    const p = toWorld(r.left + r.width / 2, r.top + r.height / 2);
    /* cascade away from anything already sitting at the centre so new items never hide old ones */
    for (let i = 0; i < 24; i++) {
      const hit = itemsRef.current.some((it) => Math.abs(it.x + it.w / 2 - p.x) < 48 && Math.abs(it.y + it.h / 2 - p.y) < 48);
      if (!hit) break;
      p.x += 44; p.y += 36;
    }
    return p;
  }, [toWorld]);

  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    const el = board.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (cx ?? r.left + r.width / 2) - r.left;
    const py = (cy ?? r.top + r.height / 2) - r.top;
    setView((v) => {
      const s = Math.min(MAX_S, Math.max(MIN_S, v.s * factor));
      const k = s / v.s;
      return { s, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
    });
  }, []);

  const fit = useCallback(() => {
    const el = board.current;
    const list = itemsRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!list.length) { setView({ x: r.width / 2, y: r.height / 2, s: 1 }); return; }
    const minX = Math.min(...list.map((i) => i.x)), minY = Math.min(...list.map((i) => i.y));
    const maxX = Math.max(...list.map((i) => i.x + i.w)), maxY = Math.max(...list.map((i) => i.y + i.h));
    const pad = 60;
    const s = Math.min(MAX_S, Math.max(MIN_S, Math.min((r.width - pad * 2) / (maxX - minX || 1), (r.height - pad * 2) / (maxY - minY || 1), 1.2)));
    setView({ s, x: r.width / 2 - ((minX + maxX) / 2) * s, y: r.height / 2 - ((minY + maxY) / 2) * s });
  }, []);

  useEffect(() => { fitRef.current = fit; }, [fit]);
  useEffect(() => { const t = window.setTimeout(rememberView, 400); return () => window.clearTimeout(t); }, [view, rememberView]);

  /* wheel: pan, ctrl/⌘ (and trackpad pinch) zooms — needs a non-passive listener */
  useEffect(() => {
    const el = board.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest("textarea")) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
      else setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const topZ = () => itemsRef.current.reduce((m, it) => Math.max(m, it.z), 0) + 1;

  /* ---------------------------------------------------------- create */
  const addText = useCallback(async (kind: "note" | "sticky", text = "", at?: { x: number; y: number }, color: StickyColor = "indigo") => {
    const p = at ?? center();
    const w = kind === "sticky" ? 200 : 260;
    const h = kind === "sticky" ? 200 : 140;
    const item: Item = {
      id: rid(), kind, x: Math.round(p.x - w / 2), y: Math.round(p.y - h / 2), w, h, z: topZ(),
      data: kind === "sticky" ? { text, color } : { text }, updatedAt: Date.now(),
    };
    setItems((l) => [...l, item]);
    setSel(item.id);
    if (!text) setEditing(item.id);
    const res = await track(api<{ item: Item }>("/items", { method: "POST", json: { id: item.id, kind, x: item.x, y: item.y, w, h, z: item.z, data: item.data } }));
    if (!res.ok && res.status !== 401) {
      setItems((l) => l.filter((it) => it.id !== item.id));
      say(res.data.error ?? "Couldn't add that note.");
    }
  }, [center, say, track]);

  const settleLocal = useCallback((id: string, server: Item | null) => {
    setItems((l) => {
      const mine = l.find((it) => it.id === id);
      if (mine?.local?.blob) window.setTimeout(() => URL.revokeObjectURL(mine.local!.blob!), 4000);
      if (!server) return l.filter((it) => it.id !== id);
      /* keep any move/resize made while it was uploading */
      const moved = mine ? { x: mine.x, y: mine.y } : {};
      return l.map((it) => (it.id === id ? { ...server, ...moved } : it));
    });
    if (server && pending.current.has(id)) {
      window.clearTimeout(flushTimer.current);
      flushTimer.current = window.setTimeout(() => void flush(), 50);
    }
  }, [flush]);

  const uploadFiles = useCallback(async (files: File[], at?: { x: number; y: number }) => {
    const images = files.filter((f) => f.type.startsWith("image/") && f.type !== "image/svg+xml").slice(0, 20);
    if (files.length && !images.length) { say("Only images can go on the canvas for now — JPEG, PNG, GIF, WebP or AVIF."); return; }
    if (!imagesEnabled) { say("Image storage isn't connected yet."); return; }
    const base = at ?? center();
    await Promise.all(images.map(async (file, i) => {
      const id = rid();
      const blob = await prepareImage(file);
      if (blob.size > MAX_BYTES) { say(`${file.name || "That image"} is over 5 MB even after compressing.`); return; }
      const url = URL.createObjectURL(blob);
      const dims = await new Promise<{ w: number; h: number }>((r) => {
        const img = new Image();
        img.onload = () => r({ w: img.naturalWidth, h: img.naturalHeight });
        img.onerror = () => r({ w: 320, h: 240 });
        img.src = url;
      });
      const s = Math.min(1, 360 / Math.max(dims.w, dims.h));
      const w = Math.round(dims.w * s), h = Math.round(dims.h * s);
      const p = { x: base.x + i * 28, y: base.y + i * 28 };
      const z = topZ() + i;
      setItems((l) => [...l, { id, kind: "image", x: p.x - w / 2, y: p.y - h / 2, w, h, z, data: { name: file.name }, updatedAt: Date.now(), local: { blob: url, busy: true } }]);
      const fd = new FormData();
      fd.append("file", blob, file.name || "image");
      fd.append("id", id); fd.append("x", String(p.x)); fd.append("y", String(p.y)); fd.append("z", String(z));
      const res = await track(api<{ item: Item }>("/upload", { method: "POST", body: fd }));
      if (res.ok) settleLocal(id, res.data.item);
      else { settleLocal(id, null); if (res.status !== 401) say(res.data.error ?? "Upload failed."); }
    }));
  }, [center, imagesEnabled, say, settleLocal, track]);

  const importUrl = useCallback(async (url: string, at?: { x: number; y: number }) => {
    const p = at ?? center();
    const id = rid();
    const w = 320, h = 132;
    setItems((l) => [...l, { id, kind: "link", x: p.x - w / 2, y: p.y - h / 2, w, h, z: topZ(), data: { url, title: hostOf(url), site: hostOf(url), description: "Fetching preview…" }, updatedAt: Date.now(), local: { busy: true } }]);
    setSel(id);
    const res = await track(api<{ item: Item }>("/import", { method: "POST", json: { url, id, x: p.x, y: p.y, z: topZ() } }));
    if (res.ok) settleLocal(id, res.data.item);
    else { settleLocal(id, null); if (res.status !== 401) say(res.data.error ?? "Couldn't add that link."); }
  }, [center, say, settleLocal, track]);

  const remove = useCallback(async (id: string) => {
    const it = itemsRef.current.find((i) => i.id === id);
    if (!it) return;
    setItems((l) => l.filter((i) => i.id !== id));
    pending.current.delete(id);
    setSel(null); setEditing(null);
    const res = await track(api(`/items/${id}`, { method: "DELETE" }));
    if (!res.ok && res.status !== 401) { setItems((l) => [...l, it]); say("Couldn't delete that."); }
    board.current?.focus({ preventScroll: true });
  }, [say, track]);

  /* ---------------------------------------------------------- paste + drop */
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (editable(e.target)) return;
      const cd = e.clipboardData;
      if (!cd) return;
      const files = Array.from(cd.files ?? []);
      if (files.length) { e.preventDefault(); void uploadFiles(files); return; }
      const text = cd.getData("text/plain").trim();
      if (!text) return;
      e.preventDefault();
      if (isUrl(text)) void importUrl(text);
      else void addText(text.length <= 140 ? "sticky" : "note", text.slice(0, 4000));
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [addText, importUrl, uploadFiles]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const at = toWorld(e.clientX, e.clientY);
    const files = Array.from(e.dataTransfer.files ?? []);
    if (files.length) { void uploadFiles(files, at); return; }
    const uri = (e.dataTransfer.getData("text/uri-list") || "").split("\n").find((l) => l && !l.startsWith("#"))?.trim();
    const text = (uri || e.dataTransfer.getData("text/plain") || "").trim();
    if (!text) return;
    if (isUrl(text)) void importUrl(text, at);
    else void addText("note", text.slice(0, 4000), at);
  };

  /* ---------------------------------------------------------- gestures */
  const onBoardDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.button !== 1) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const target = e.target as HTMLElement;
    const onBg = target === board.current || target.classList.contains("sp-world");
    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values());
      gesture.current = { type: "pinch", sx: (a.x + b.x) / 2, sy: (a.y + b.y) / 2, ox: viewRef.current.x, oy: viewRef.current.y, d0: Math.hypot(a.x - b.x, a.y - b.y), s0: viewRef.current.s };
      return;
    }
    if (!onBg && e.button !== 1) return;
    setSel(null); setEditing(null); setLinkBox(false);
    gesture.current = { type: "pan", sx: e.clientX, sy: e.clientY, ox: viewRef.current.x, oy: viewRef.current.y };
    try { board.current?.setPointerCapture(e.pointerId); } catch {}
  };

  const startItem = (e: RPointerEvent<HTMLDivElement>, it: Item) => {
    if (e.button !== 0) return;
    const t = e.target as HTMLElement;
    if (t.closest("[data-nodrag]") || (editing === it.id && t.closest("textarea"))) return;
    e.stopPropagation();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setSel(it.id);
    if (editing && editing !== it.id) setEditing(null);
    const resize = Boolean(t.closest(".sp-resize"));
    gesture.current = resize
      ? { type: "resize", id: it.id, sx: e.clientX, sy: e.clientY, ox: it.x, oy: it.y, ow: it.w, oh: it.h, aspect: it.kind === "image" ? it.w / it.h : 0 }
      : { type: "move", id: it.id, sx: e.clientX, sy: e.clientY, ox: it.x, oy: it.y, moved: false };
    const z = topZ();
    if (it.z < z - 1) patch(it.id, { z }, 900);
    try { board.current?.setPointerCapture(e.pointerId); } catch {}
  };

  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;
    const s = viewRef.current.s;
    if (g.type === "pinch") {
      const pts = Array.from(pointers.current.values());
      if (pts.length < 2) return;
      const [a, b] = pts;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = board.current!.getBoundingClientRect();
      const ns = Math.min(MAX_S, Math.max(MIN_S, (g.s0 ?? 1) * (d / (g.d0 || 1))));
      const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      const k = ns / (g.s0 ?? 1);
      setView({ s: ns, x: mx - (g.sx - r.left - g.ox) * k, y: my - (g.sy - r.top - g.oy) * k });
      return;
    }
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy;
    if (g.type === "pan") { setView((v) => ({ ...v, x: g.ox + dx, y: g.oy + dy })); return; }
    if (!g.id) return;
    if (g.type === "move") {
      if (!g.moved && Math.hypot(dx, dy) < 3) return;
      g.moved = true;
      const id = g.id;
      setItems((l) => l.map((it) => (it.id === id ? { ...it, x: Math.round(g.ox + dx / s), y: Math.round(g.oy + dy / s) } : it)));
    } else if (g.type === "resize") {
      let w = Math.max(80, (g.ow ?? 100) + dx / s);
      let h = Math.max(60, (g.oh ?? 100) + dy / s);
      if (g.aspect && !e.shiftKey) h = w / g.aspect;
      w = Math.round(Math.min(4000, w)); h = Math.round(Math.min(4000, h));
      const id = g.id;
      setItems((l) => l.map((it) => (it.id === id ? { ...it, w, h } : it)));
    }
  };

  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!g) return;
    if (g.type === "pinch" && pointers.current.size > 0) return;
    gesture.current = null;
    if (g.type === "pan" || g.type === "pinch") { rememberView(); return; }
    const it = itemsRef.current.find((i) => i.id === g.id);
    if (!it) return;
    if (g.type === "move" && g.moved) patch(it.id, { x: it.x, y: it.y });
    if (g.type === "resize") patch(it.id, { w: it.w, h: it.h });
  };

  /* ---------------------------------------------------------- keyboard */
  const onBoardKey = (e: RKeyboardEvent<HTMLDivElement>) => {
    if (editable(e.target)) return;
    const k = e.key;
    if (k === "+" || k === "=") { e.preventDefault(); zoomAt(1.2); }
    else if (k === "-" || k === "_") { e.preventDefault(); zoomAt(1 / 1.2); }
    else if (k === "0") { e.preventDefault(); setView((v) => { const r = board.current!.getBoundingClientRect(); const c = { x: (r.width / 2 - v.x) / v.s, y: (r.height / 2 - v.y) / v.s }; return { s: 1, x: r.width / 2 - c.x, y: r.height / 2 - c.y }; }); }
    else if (k === "f" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); fit(); }
    else if (k === "n" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); void addText("note"); }
    else if (k === "s" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); void addText("sticky"); }
    else if (k === "Escape") { if (full) setFull(false); setSel(null); setEditing(null); }
    else if (k.startsWith("Arrow") && !sel) {
      e.preventDefault();
      const step = e.shiftKey ? 120 : 40;
      setView((v) => ({ ...v, x: v.x + (k === "ArrowLeft" ? step : k === "ArrowRight" ? -step : 0), y: v.y + (k === "ArrowUp" ? step : k === "ArrowDown" ? -step : 0) }));
    }
  };

  const onItemKey = (e: RKeyboardEvent<HTMLDivElement>, it: Item) => {
    if (editable(e.target)) {
      if (e.key === "Escape") { e.preventDefault(); setEditing(null); (e.currentTarget as HTMLElement).focus(); }
      return;
    }
    const k = e.key;
    if (k === "Delete" || k === "Backspace") { e.preventDefault(); void remove(it.id); }
    else if (k === "Enter") {
      e.preventDefault();
      if (it.kind === "note" || it.kind === "sticky") setEditing(it.id);
      else if (it.kind === "link" && typeof it.data.url === "string") window.open(it.data.url, "_blank", "noopener,noreferrer");
    } else if (k.startsWith("Arrow")) {
      e.preventDefault();
      e.stopPropagation();
      const step = e.shiftKey ? 40 : 8;
      const dx = k === "ArrowLeft" ? -step : k === "ArrowRight" ? step : 0;
      const dy = k === "ArrowUp" ? -step : k === "ArrowDown" ? step : 0;
      if (e.altKey && dx + dy) {
        patch(it.id, it.kind === "image" ? { w: Math.max(80, it.w + dx + dy), h: Math.max(60, (it.w + dx + dy) * (it.h / it.w)) } : { w: Math.max(80, it.w + dx), h: Math.max(60, it.h + dy) }, 600);
      } else patch(it.id, { x: it.x + dx, y: it.y + dy }, 600);
    } else if (k === "Escape") { setSel(null); board.current?.focus(); }
  };

  /* ---------------------------------------------------------- fullscreen */
  useEffect(() => {
    if (!full) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !editable(e.target)) setFull(false); };
    window.addEventListener("keydown", esc);
    return () => { root.style.overflow = prev; window.removeEventListener("keydown", esc); };
  }, [full]);
  /* re-fit when entering / leaving full screen (not on first mount: keep the saved view) */
  useEffect(() => {
    if (!fullOnce.current) { fullOnce.current = true; return; }
    const t = window.setTimeout(() => fitRef.current(), 30);
    return () => window.clearTimeout(t);
  }, [full]);

  const lock = async () => {
    await flush();
    await api("/lock", { method: "POST" });
    onLockedRef.current();
  };

  const sorted = useMemo(() => [...items].sort((a, b) => a.z - b.z), [items]);
  const grid = 24 * view.s;

  const saveLabel = save === "saving" ? "Saving…" : save === "saved" ? "Saved" : save === "offline" ? "Offline — will retry" : save === "error" ? "Couldn't save — retrying" : "";

  return (
    <div className={`sp-canvas${full ? " is-full" : ""}`}>
      <div className="sp-bar" role="toolbar" aria-label="Canvas tools">
        <button type="button" className="sp-tool" onClick={() => void addText("note")} title="Text note (N)"><PenIcon /><span>Note</span></button>
        <button type="button" className="sp-tool" onClick={() => void addText("sticky")} title="Sticky note (S)"><span className="sp-sticky-ico" aria-hidden="true" /><span>Sticky</span></button>
        <button type="button" className="sp-tool" onClick={() => fileInput.current?.click()} title="Upload images"><LifeIcon /><span>Image</span></button>
        <button type="button" className="sp-tool" aria-expanded={linkBox} onClick={() => setLinkBox((b) => !b)} title="Add a link"><LinkIcon /><span>Link</span></button>
        <span className="sp-bar-sep" aria-hidden="true" />
        <button type="button" className="sp-tool sp-tool-icon sp-tool-zoom" onClick={() => zoomAt(1 / 1.2)} aria-label="Zoom out">−</button>
        <button type="button" className="sp-tool sp-zoom" onClick={fit} title="Fit everything (F)" aria-label={`Zoom ${Math.round(view.s * 100)}%, fit everything`}>{Math.round(view.s * 100)}%</button>
        <button type="button" className="sp-tool sp-tool-icon sp-tool-zoom" onClick={() => zoomAt(1.2)} aria-label="Zoom in">+</button>
        <span className="sp-bar-sep" aria-hidden="true" />
        <button type="button" className="sp-tool sp-tool-icon" onClick={() => setFull((f) => !f)} aria-label={full ? "Exit full screen" : "Full screen"} aria-pressed={full}>{full ? <ShrinkIcon /> : <ExpandIcon />}</button>
        <button type="button" className="sp-tool sp-tool-icon" onClick={() => void lock()} aria-label="Lock canvas" title="Lock"><LockIcon /></button>
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/gif,image/webp,image/avif" multiple hidden onChange={(e) => { void uploadFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      </div>

      {linkBox ? (
        <form
          className="sp-linkbox"
          onSubmit={(e) => {
            e.preventDefault();
            const v = linkVal.trim();
            const url = /^https?:\/\//i.test(v) ? v : `https://${v}`;
            if (!isUrl(url)) { say("That doesn't look like a web address."); return; }
            setLinkVal(""); setLinkBox(false);
            void importUrl(url);
          }}
        >
          <label className="visually-hidden" htmlFor="sp-link-in">Web address</label>
          <input id="sp-link-in" autoFocus inputMode="url" placeholder="Paste a link or an image URL" value={linkVal} onChange={(e) => setLinkVal(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setLinkBox(false); }} />
          <button type="submit" className="sp-btn sp-btn-solid">Add</button>
        </form>
      ) : null}

      <p className={`sp-status is-${save}`} aria-live="polite">{saveLabel ? <><i aria-hidden="true" />{saveLabel}</> : null}</p>

      <div
        ref={board}
        className={`sp-board${dragOver ? " is-drop" : ""}`}
        tabIndex={0}
        role="application"
        aria-roledescription="canvas"
        aria-label="Private canvas. Paste images or links, drop files, N for a note, S for a sticky, plus and minus to zoom, F to fit, arrow keys to pan."
        style={{ backgroundSize: `${grid}px ${grid}px`, backgroundPosition: `${view.x}px ${view.y}px` }}
        onPointerDown={onBoardDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onBoardKey}
        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; if (!dragOver) setDragOver(true); }}
        onDragLeave={(e) => { if (e.currentTarget === e.target) setDragOver(false); }}
        onDrop={onDrop}
      >
        <div className="sp-world" style={{ transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.s})` }}>
          {sorted.map((it, rank) => {
            const selected = sel === it.id;
            const isEditing = editing === it.id;
            const text = typeof it.data.text === "string" ? it.data.text : "";
            const label = it.kind === "image" ? `Image${it.data.name ? ` ${String(it.data.name)}` : ""}` : it.kind === "link" ? `Link: ${String(it.data.title ?? it.data.url ?? "")}` : `${it.kind === "sticky" ? "Sticky" : "Note"}: ${text.slice(0, 60) || "empty"}`;
            return (
              <div
                key={it.id}
                className={`sp-item${selected ? " is-sel" : ""}${it.local?.busy ? " is-busy" : ""}`}
                data-kind={it.kind}
                data-color={it.kind === "sticky" ? String(it.data.color ?? "indigo") : undefined}
                style={{ transform: `translate3d(${it.x}px, ${it.y}px, 0)`, width: it.w, height: it.h, zIndex: rank + 1 }}
                tabIndex={0}
                role="group"
                aria-label={label}
                onPointerDown={(e) => startItem(e, it)}
                onFocus={() => setSel(it.id)}
                onKeyDown={(e) => onItemKey(e, it)}
                onDoubleClick={() => { if (it.kind === "note" || it.kind === "sticky") setEditing(it.id); }}
              >
                {it.kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.local?.blob ?? `/api/space/file?key=${encodeURIComponent(String(it.data.key ?? ""))}`} alt={String(it.data.name ?? "")} draggable={false} decoding="async" />
                ) : it.kind === "link" ? (
                  <div className="sp-link">
                    {typeof it.data.previewKey === "string" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="sp-link-pv" src={`/api/space/file?key=${encodeURIComponent(it.data.previewKey)}`} alt="" draggable={false} />
                    ) : null}
                    <div className="sp-link-body">
                      <span className="sp-link-site">
                        {typeof it.data.favicon === "string" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={it.data.favicon} alt="" width={16} height={16} referrerPolicy="no-referrer" draggable={false} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                        ) : <LinkIcon aria-hidden="true" />}
                        {String(it.data.site ?? hostOf(String(it.data.url ?? "")))}
                      </span>
                      <span className="sp-link-t">{String(it.data.title ?? "")}</span>
                      {it.data.description ? <span className="sp-link-d">{String(it.data.description)}</span> : null}
                    </div>
                  </div>
                ) : isEditing ? (
                  <textarea
                    autoFocus
                    aria-label={it.kind === "sticky" ? "Sticky note text" : "Note text"}
                    value={text}
                    maxLength={it.kind === "sticky" ? 1000 : 4000}
                    placeholder="Write something…"
                    onChange={(e) => patch(it.id, { text: e.target.value }, 700)}
                    onBlur={() => setEditing((v) => (v === it.id ? null : v))}
                  />
                ) : (
                  <p className="sp-note-txt">{text || <span className="sp-note-ph">Double-click to write</span>}</p>
                )}

                {it.local?.busy ? <span className="sp-busy" aria-hidden="true" /> : null}

                {selected && !it.local?.busy ? (
                  <div className="sp-item-tools" data-nodrag style={{ transform: `scale(${1 / view.s})` }}>
                    {it.kind === "sticky" ? STICKY_COLORS.map((c) => (
                      <button key={c} type="button" className="sp-swatch" data-color={c} aria-label={`${COLOR_LABEL[c]} sticky`} aria-pressed={it.data.color === c} onClick={() => patch(it.id, { color: c }, 200)} />
                    )) : null}
                    {it.kind === "note" || it.kind === "sticky" ? <button type="button" onClick={() => setEditing(it.id)} aria-label="Edit text"><PenIcon /></button> : null}
                    {it.kind === "link" && typeof it.data.url === "string" ? <a href={it.data.url} target="_blank" rel="noopener noreferrer" aria-label="Open link in a new tab"><ArrowUpRight /></a> : null}
                    {it.kind === "image" && typeof it.data.key === "string" ? <a href={`/api/space/file?key=${encodeURIComponent(it.data.key)}`} target="_blank" rel="noopener" aria-label="Open image full size"><ExpandIcon /></a> : null}
                    <button type="button" onClick={() => void remove(it.id)} aria-label="Delete"><TrashIcon /></button>
                  </div>
                ) : null}
                {selected && !it.local?.busy ? <span className="sp-resize" aria-hidden="true" style={{ transform: `scale(${1 / view.s})` }} /> : null}
              </div>
            );
          })}
        </div>

        {loaded && !items.length ? (
          <div className="sp-hint" aria-hidden="true">
            <p className="sp-hint-t">Your canvas is empty</p>
            <p>Paste an image or a link (<kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>V</kbd>), drop files here, or add a note.</p>
          </div>
        ) : null}
        {!loaded ? <div className="sp-hint" aria-hidden="true"><span className="sp-spin" /></div> : null}
        {dragOver ? <div className="sp-drop" aria-hidden="true"><span>Drop to add</span></div> : null}
      </div>

      <p className="sp-toast" role="status" aria-live="polite" data-on={toast ? "1" : "0"}>{toast}</p>
    </div>
  );
}
