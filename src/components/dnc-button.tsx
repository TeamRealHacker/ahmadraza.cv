"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { play } from "@/lib/sound";

/**
 * The big red button. A physical emergency button (metal plate, hazard ring,
 * a red dome that really goes down, a flip-up acrylic safety cover) framed in
 * ASCII, stuck on the page like a sticker at a random spot.
 *
 * <DncFloat> lives once in the layout, after the page and before the footer
 * (so it sits in the tab order there). It renders nothing on the server. On
 * each page, once fonts are in and the browser is idle, it measures the
 * page's content boxes ONCE, then throws random darts at the page body until
 * one lands where the sticker covers no text, link, image or card, and pins
 * the button there (position: absolute in document coordinates, a small tilt).
 * The last spot per page is remembered for the session, so a reload lands
 * somewhere else. Absolute positioning moves nothing else: CLS stays 0. It
 * re-measures only when the window width changes or the page grows/shrinks.
 */
const LABELS = ["DO NOT PRESS", "SERIOUSLY. DON'T.", "NOT A BUTTON", "NOTHING HAPPENS", "DON'T. JUST DON'T."];
const OFF = /^\/(do-not-click|space|admin|vault)(\/|$)/;
const CONTENT = new Set(["A", "BUTTON", "INPUT", "TEXTAREA", "SELECT", "IMG", "SVG", "VIDEO", "CANVAS", "IFRAME", "PICTURE", "LABEL", "SUMMARY", "HR", "PRE", "CODE", "LI"]);
const SURFACES = ".avatar,.cv-btn,.btn,.msg-cta,.gh-card,.quote,.theater,.wcard,.gh-repo,.oss-ship,.react,.row,.card,[class*=card],figure,blockquote,form,table,[role=button],[tabindex]";

type Spot = { x: number; y: number; r: number; s: number; w: number; h: number };
type Box = [number, number, number, number];

function seeded(seed: number) {
  let t = seed >>> 0;
  return () => { t = (t + 0x6d2b79f5) >>> 0; let z = t; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
}

/** One pass over the page: every box the sticker must not cover, in document coordinates. */
function contentBoxes(sx: number, sy: number): Box[] {
  const out: Box[] = [];
  const scope = document.querySelector("main") ?? document.body;
  const push = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    out.push([r.left + sx, r.top + sy, r.right + sx, r.bottom + sy]);
  };
  for (const el of Array.from(scope.querySelectorAll("*"))) {
    if (el.closest(".dnc-float")) continue;
    const tag = el.tagName.toUpperCase();
    if (el.parentElement?.closest("svg")) continue;
    let hit = CONTENT.has(tag) || el.matches(SURFACES);
    if (!hit) for (const n of Array.from(el.childNodes)) if (n.nodeType === 3 && n.textContent && n.textContent.trim()) { hit = true; break; }
    if (hit) { push(el); continue; }
    /* anything that paints a panel (a background, a border, a shadow) counts as content too */
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 24 || r.width > window.innerWidth - 4) continue;
    const cs = getComputedStyle(el);
    if (cs.backgroundImage !== "none" || !/^(rgba\(.*, 0\)|transparent)$/.test(cs.backgroundColor) || cs.borderTopWidth !== "0px" || cs.boxShadow !== "none")
      out.push([r.left + sx, r.top + sy, r.right + sx, r.bottom + sy]);
  }
  /* fixed chrome (sound toggle, lamp, brush, cv peek, dock...): on wide screens a narrow
     piece hugging the left or right edge blocks its whole column, because the sticker
     would slide under it while scrolling; everything else is kept clear where it sits
     at the top of the page, which is what a fresh visit sees */
  const W = document.documentElement.clientWidth, H = document.documentElement.scrollHeight;
  for (const el of Array.from(document.body.querySelectorAll("body > *:not(main):not(footer), body > *:not(main):not(footer) *"))) {
    if (el.closest(".dnc-float, .dnc-probe, svg") && el.tagName.toUpperCase() !== "SVG") continue;
    if (getComputedStyle(el).position !== "fixed") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || r.width > W * 0.9) continue;
    const edge = r.left < 90 || r.right > W - 90;
    if (W >= 1024 && edge && r.width < 160) out.push([r.left, 0, r.right, H]);
    else out.push([r.left, r.top, r.right, r.bottom]);
  }
  return out;
}

function findSpot(path: string, seed: number, bw: number, bh: number): Spot | null {
  const sx = window.scrollX, sy = window.scrollY;
  const W = document.documentElement.clientWidth;
  const mobile = W < 640;
  const foot = document.querySelector(".site-foot .foot-content");
  const yMax = (foot ? foot.getBoundingClientRect().top + sy : document.documentElement.scrollHeight) - 16;
  const yMin = mobile ? 24 : 40;
  const boxes = contentBoxes(sx, sy);
  let last: { x: number; y: number } | null = null;
  try { last = JSON.parse(sessionStorage.getItem("ar_dnc:" + path) || "null"); } catch {}
  const rnd = seeded(seed);
  const save = (sp: Spot) => { try { sessionStorage.setItem("ar_dnc:" + path, JSON.stringify({ x: sp.x, y: sp.y })); } catch {} return sp; };
  for (const [s, pad] of mobile ? [[0.6, 10], [0.5, 8], [0.42, 6]] : [[0.74, 16], [0.62, 12], [0.5, 8]]) {
    const w = bw * s, h = bh * s, edge = mobile ? 6 : 20;
    if (W - w - edge * 2 < 0 || yMax - yMin - h < 0) continue;
    for (let k = 0; k < 900; k++) {
      const x = edge + rnd() * (W - w - edge * 2), y = yMin + rnd() * (yMax - yMin - h);
      if (last && Math.abs(last.x - x) < w * 1.2 && Math.abs(last.y - y) < h * 1.5 && k < 600) continue;
      const r = Math.round((rnd() * 2 - 1) * (mobile ? 40 : 65)) / 10;
      const tilt = Math.ceil(0.5 * Math.max(w, h) * Math.sin((Math.abs(r) * Math.PI) / 180)) + pad;
      const x0 = x - tilt, y0 = y - tilt, x1 = x + w + tilt, y1 = y + h + tilt;
      let ok = true;
      for (const b of boxes) if (b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0) { ok = false; break; }
      if (!ok) continue;
      return save({ x: Math.round(x), y: Math.round(y), r, s, w: Math.round(w), h: Math.round(h) });
    }
    /* darts missed (a crowded page): sweep a grid for every free spot, then pick one at random */
    const free: [number, number][] = [], step = mobile ? 8 : 16, tilt = pad + 4;
    for (let y = yMin; y + h < yMax; y += step) for (let x = edge; x + w < W - edge; x += step) {
      const x0 = x - tilt, y0 = y - tilt, x1 = x + w + tilt, y1 = y + h + tilt;
      let ok = true;
      for (const b of boxes) if (b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0) { ok = false; break; }
      if (ok) free.push([x, y]);
    }
    if (free.length) {
      const far = last ? free.filter(([x, y]) => Math.abs(last.x - x) > w || Math.abs(last.y - y) > h) : free;
      const pool = far.length ? far : free;
      const [x, y] = pool[Math.floor(rnd() * pool.length)];
      return save({ x, y, r: Math.round((rnd() * 2 - 1) * 15) / 10, s, w: Math.round(w), h: Math.round(h) });
    }
  }
  return null;
}

export function DncFloat() {
  const path = usePathname();
  const [spot, setSpot] = useState<Spot | null>(null);
  const [label, setLabel] = useState(LABELS[0]);
  const probe = useRef<HTMLDivElement>(null);
  const [measure, setMeasure] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- client-only random placement, nothing on the server */
    setSpot(null);
    setMeasure(false);
    if (OFF.test(path)) return;
    setLabel(LABELS[Math.floor(Math.random() * LABELS.length)]);
    /* eslint-enable react-hooks/set-state-in-effect */
    let dead = false, idle = 0, t = 0;
    const ric = (fn: () => void) => {
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(fn, { timeout: 2500 });
      else t = window.setTimeout(fn, 400);
    };
    const start = () => {
      if (dead) return;
      /* wait out the page-in slide, then the fonts, then an idle moment */
      t = window.setTimeout(() => { (document.fonts?.ready ?? Promise.resolve()).then(() => { if (!dead) ric(() => !dead && setMeasure(true)); }); }, 900);
    };
    if (document.readyState === "complete") start(); else window.addEventListener("load", start, { once: true });
    return () => { dead = true; window.clearTimeout(t); if (idle) window.cancelIdleCallback?.(idle); window.removeEventListener("load", start); };
  }, [path]);

  /* the probe renders hidden at 0,0 once, so the real size is known; then the darts fly */
  useEffect(() => {
    if (!measure || !probe.current) return;
    const el = probe.current.firstElementChild as HTMLElement | null;
    if (!el) return;
    const bw = el.offsetWidth, bh = el.offsetHeight;
    const seed = (Math.random() * 2 ** 31) | 0;
    const place = () => setSpot(findSpot(path, seed, bw, bh));
    place();
    /* re-place only when the page itself changes size (width, or content loading in) */
    let lw = document.documentElement.clientWidth, lh = 0, rt = 0;
    const main = document.querySelector("main");
    const ro = new ResizeObserver((es) => {
      for (const e of es) {
        const h = Math.round(e.contentRect.height);
        if (!lh) { lh = h; continue; }
        const w = document.documentElement.clientWidth;
        if (Math.abs(h - lh) < 24 && w === lw) continue;
        lh = h; lw = w;
        window.clearTimeout(rt);
        rt = window.setTimeout(place, 300);
      }
    });
    if (main) ro.observe(main);
    const onResize = () => { window.clearTimeout(rt); rt = window.setTimeout(() => { const w = document.documentElement.clientWidth; if (w !== lw) { lw = w; place(); } }, 300); };
    window.addEventListener("resize", onResize, { passive: true });
    return () => { ro.disconnect(); window.removeEventListener("resize", onResize); window.clearTimeout(rt); };
  }, [measure, path]);

  if (OFF.test(path) || !measure) return null;
  if (!spot) return <div className="dnc-probe" ref={probe} aria-hidden="true"><DncButton label={label} /></div>;
  return (
    <div className="dnc-float" style={{ left: spot.x, top: spot.y, width: spot.w, height: spot.h, "--rot": `${spot.r}deg`, "--s": spot.s } as CSSProperties} data-dnc-spot="">
      <DncButton label={label} />
    </div>
  );
}

export function DncButton({ label = LABELS[0] }: { label?: string }) {
  const router = useRouter();
  const host = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const el = host.current;
    const wasOpen = el?.hasAttribute("data-open");
    el?.setAttribute("data-open", "");
    router.prefetch("/do-not-click");
    /* lid first (if it was shut), then the press, then off we go */
    later(() => { el?.setAttribute("data-press", ""); play("press"); }, wasOpen ? 0 : 240);
    later(() => { el?.setAttribute("data-fired", ""); }, wasOpen ? 140 : 380);
    later(() => router.push("/do-not-click"), wasOpen ? 520 : 760);
    later(() => { busy.current = false; el?.removeAttribute("data-press"); el?.removeAttribute("data-fired"); }, 2200);
  };

  return (
    <div className="dncb" ref={host} data-dnc="">
      <pre className="dncb-ascii dncb-top" aria-hidden="true">{"+--[ !! WARNING ]-------------+"}</pre>
      <div className="dncb-body">
        <a
          href="/do-not-click"
          className="dncb-btn"
          aria-label="Do not click this button"
          onClick={go}
          onPointerEnter={() => host.current?.setAttribute("data-open", "")}
          onPointerLeave={() => { if (!busy.current) host.current?.removeAttribute("data-open"); }}
          onFocus={() => host.current?.setAttribute("data-open", "")}
          onBlur={() => { if (!busy.current) host.current?.removeAttribute("data-open"); }}
          onPointerDown={() => host.current?.setAttribute("data-press", "")}
          onPointerUp={() => { if (!busy.current) host.current?.removeAttribute("data-press"); }}
        >
          <span className="dncb-plate">
            <span className="dncb-hazard" aria-hidden="true" />
            <span className="dncb-well" aria-hidden="true">
              <span className="dncb-cap"><span className="dncb-shine" /></span>
            </span>
            <span className="dncb-screw s1" aria-hidden="true" /><span className="dncb-screw s2" aria-hidden="true" />
            <span className="dncb-screw s3" aria-hidden="true" /><span className="dncb-screw s4" aria-hidden="true" />
          </span>
          <span className="dncb-cover" aria-hidden="true"><span className="dncb-hinge" /></span>
        </a>
        <p className="dncb-label" aria-hidden="true">
          <span className="dncb-caret">&gt;</span> {label}<span className="dncb-blink">_</span>
        </p>
      </div>
      <pre className="dncb-ascii dncb-bot" aria-hidden="true">{"+-------------[ v0.0.1 ]------+"}</pre>
    </div>
  );
}
