"use client";

import { useEffect, useRef } from "react";
import { subscribe, isScrolling } from "@/lib/ticker";

/**
 * Winter: one fixed canvas for the falling snow, one rAF loop.
 *
 * Flakes fall in three depths. The middle depth lives on the "page plane":
 * those flakes land on the top edge of buttons, cards, the avatar and the
 * dock, and build a small drift there (a height map per element, capped,
 * relaxed to a natural slope, melting slowly). Far flakes drift past behind,
 * a few big soft ones float in front.
 *
 * The drifts are NOT drawn on the fixed canvas: each one is its own small
 * canvas placed in a document-positioned layer (or a fixed layer for the
 * dock), so it scrolls with its element on the compositor and can never lag
 * or jump while the page moves. It is redrawn only when its snow changed,
 * at most 8x a second, and only while on screen.
 *
 * Cost control: element rects are measured only on resize / ResizeObserver /
 * DOM change (debounced) and once when a scroll ends, kept in document
 * coordinates, so no frame reads layout. Falling snow at DPR 1 (soft dots),
 * 30 fps from the shared ticker. Drift physics runs at 8 Hz for on-screen
 * surfaces only; offscreen ones cost nothing. Collisions use x-buckets.
 * Flake count is capped by screen and device.
 */

const SELECTORS = [
  ".dock-glass", ".btn", ".links a", ".msg-cta",
  ".theater", ".page-head .btn",
].join(",");
/** How far the dock slides down when it tucks away (matches .dock[data-hide] in globals.css). */
const DOCK_HIDE = 120;
const OFF_PATHS = /^\/(space|admin|vault)(\/|$)/;
const STEP = 2; /* height-map column width, CSS px */
const MAX_COLLIDERS = 56;
/** The footer moon always gets its snow cap, whatever else is on the page. */
const FIRST = ".foot-moon";
const PAD = 28; /* room above a surface for its drift */

type Collider = {
  el: HTMLElement;
  fixed: boolean;
  x: number; y: number; w: number; h: number; /* doc coords (viewport coords when fixed) */
  vy: number; /* top in viewport, this frame */
  n: number;
  surf: Float32Array; /* surface offset from y per column (rounded corners / circle) */
  cap: Float32Array; /* max drift per column */
  hm: Float32Array; /* drift height per column */
  hidden: boolean;
  dirty: boolean;
  acc: number; /* steady snowfall accumulator */
  maxH: number;
  pc: HTMLCanvasElement; /* the drift's own canvas, riding with the element */
  pg: CanvasRenderingContext2D;
  bw: number; bh: number; /* canvas CSS size */
  bmpDirty: boolean;
  dead: boolean;
};

type Flake = {
  x: number; y: number; r: number; z: number; vy: number; ph: number; sw: number; sf: number;
  a: number; s: number; collide: boolean;
  land: Collider | null; ldx: number; life: number;
};

type Puff = { x: number; y: number; vx: number; vy: number; r: number; life: number };

const store = new WeakMap<HTMLElement, { w: number; hm: Float32Array; pc: HTMLCanvasElement }>();
const fixedCache = new WeakMap<HTMLElement, number>(); /* 0 normal, 1 fixed, 2 skip (sticky) */

function positionKind(el: HTMLElement): number {
  const c = fixedCache.get(el);
  if (c !== undefined) return c;
  let k = 0;
  for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
    const p = getComputedStyle(n).position;
    if (p === "fixed") { k = 1; break; }
    if (p === "sticky") { k = 2; break; }
  }
  fixedCache.set(el, k);
  return k;
}

function makeSprite(blur: number, rgb: string): HTMLCanvasElement {
  const s = 64, c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  const core = Math.max(0.05, 0.5 - blur * 0.45);
  grd.addColorStop(0, `rgba(${rgb},1)`);
  grd.addColorStop(core, `rgba(${rgb},${0.95 - blur * 0.3})`);
  grd.addColorStop(Math.min(0.98, core + 0.25 + blur * 0.3), `rgba(${rgb},${0.25 - blur * 0.1})`);
  grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  return c;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

export function Snow({ pathname }: { pathname: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ route: (p: string) => void } | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d", { alpha: true });
    if (!ctx) return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const coarse = matchMedia("(pointer: coarse)").matches;
    const weak = (nav.hardwareConcurrency || 4) <= 4 || (nav.deviceMemory || 8) <= 4 || coarse;
    const saveData = !!nav.connection?.saveData;
    let W = 0, H = 0, dpr = 1;
    let target = 0, budget = 1;
    let dark = document.documentElement.classList.contains("dark");
    let sprites: HTMLCanvasElement[] = [];
    let cols: Collider[] = [];
    const flakes: Flake[] = [];
    const puffs: Puff[] = [];
    let last = 0, t = 0, ema = 1 / 30, slow = 0, fc = 0;
    let off = OFF_PATHS.test(location.pathname);
    let scrollY = window.scrollY, lastScroll = scrollY;
    let px = -999, py = -999, pvx = 0, pvy = 0;
    let gust = 0, gustT = rand(6, 14);
    let burstT = 0, frozen = false; /* egg hooks: a blizzard burst, and time freeze */
    const pdpr = Math.min(2, window.devicePixelRatio || 1); /* drifts are small: draw them crisp */
    const docLayer = document.createElement("div"), fixLayer = document.createElement("div");
    docLayer.className = "snow-piles"; fixLayer.className = "snow-piles is-fixed";
    docLayer.setAttribute("aria-hidden", "true"); fixLayer.setAttribute("aria-hidden", "true");
    document.body.append(docLayer, fixLayer);
    if ((window as Window & { __dockHidden?: boolean }).__dockHidden) fixLayer.setAttribute("data-hide", "");
    let ox = 0, oy = 0; /* document origin of the doc layer (0,0 unless body is offset) */

    const paintSprites = () => {
      const rgb = dark ? "255,255,255" : "176,190,212";
      sprites = [makeSprite(0, rgb), makeSprite(0.45, rgb), makeSprite(0.9, rgb)];
    };

    /* no real GPU (the banner found a CPU-emulated one): the compositor redraws
       the whole screen on the CPU for every snow frame, so snow runs at 20 fps */
    const softGfx = () => document.documentElement.dataset.gfx === "soft";
    let fpsNow = 30;
    const pace = () => { const f = softGfx() ? 20 : 30; if (f !== fpsNow) { fpsNow = f; tk.setFps(f); size(); } };
    const size = () => {
      W = window.innerWidth; H = window.innerHeight;
      dpr = 1; /* soft dots: DPR 1 looks the same and costs 2-4x less fill on hi-DPI screens */
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cap = (saveData ? 45 : weak ? 100 : 170) * (softGfx() ? 0.7 : 1);
      target = Math.round(Math.min(cap, Math.max(36, (W * H) / 7000)) * budget * (burstT > 0 ? 2.6 : 1));
    };

    const spawn = (f: Flake | null, top: boolean): Flake => {
      const z = Math.pow(Math.random(), 0.8);
      const front = z > 0.93;
      const r = front ? rand(3.8, 7) : (0.7 + z * 2.6) * rand(0.75, 1.25);
      const o = f ?? ({} as Flake);
      o.z = z; o.r = r;
      o.x = rand(-0.15, 1.15) * W;
      o.y = top ? rand(-40, -6) : rand(-20, H);
      o.vy = (front ? rand(70, 95) : 16 + z * 58) * rand(0.85, 1.15);
      o.ph = rand(0, Math.PI * 2); o.sw = rand(6, 22) * (0.4 + z); o.sf = rand(0.6, 1.6);
      o.a = front ? rand(0.18, 0.32) : (dark ? 0.35 + z * 0.55 : 0.45 + z * 0.5) * rand(0.8, 1);
      o.s = front ? 2 : z < 0.3 ? 1 : 0;
      o.collide = !front && z > 0.32;
      o.land = null; o.ldx = 0; o.life = 0;
      return o;
    };

    /* ------------------------------------------------------------ colliders */
    /* a surface inside a reveal that has not landed yet (not in view, or still
       sliding into place) keeps its pile hidden: the pile is placed where the
       element rests, so showing it mid-slide would make it float */
    const revealing = (el: Element) => {
      for (let a: Element | null = el.closest("[data-rv]"); a; a = a.parentElement?.closest("[data-rv]") ?? null) {
        if (!a.hasAttribute("data-in")) return true;
        if (typeof a.getAnimations === "function" && a.getAnimations().some((x) => x.playState === "running" || x.pending)) return true;
      }
      return false;
    };
    const place = (c: Collider) => {
      c.pc.style.transform = c.fixed
        ? `translate3d(${(c.x - 2).toFixed(1)}px,${(c.y - PAD).toFixed(1)}px,0)`
        : `translate3d(${(c.x - 2 - ox).toFixed(1)}px,${(c.y - PAD - oy).toFixed(1)}px,0)`;
    };
    const measure = () => {
      const sy = window.scrollY;
      const lr = docLayer.getBoundingClientRect();
      ox = lr.left + window.scrollX; oy = lr.top + sy;
      const old = cols;
      const els = [...Array.from(document.querySelectorAll<HTMLElement>(FIRST)), ...Array.from(document.querySelectorAll<HTMLElement>(SELECTORS))];
      const next: Collider[] = [];
      for (const el of els) {
        if (next.length >= MAX_COLLIDERS) break;
        /* the hero stays crisp: no drifts on the avatar, CV button or first CTAs */
        if (el.closest(".profile")) continue;
        const kind = positionKind(el);
        if (kind === 2) continue;
        const r0 = el.getBoundingClientRect();
        /* the tucked-away dock is measured where it rests (its drift layer shares the hide transform) */
        const r = kind === 1 && (window as Window & { __dockHidden?: boolean }).__dockHidden && el.closest(".dock")
          ? new DOMRect(r0.x, r0.y - DOCK_HIDE, r0.width, r0.height) : r0;
        if (r.width < 26 || r.height < 14 || r.width > Math.max(1400, W)) continue;
        const fixed = kind === 1;
        const isMoon = el.classList.contains("foot-moon");
        const isCircle = isMoon || el.classList.contains("avatar") || el.classList.contains("cv-btn");
        const cs = getComputedStyle(el);
        const rad = isCircle ? r.width / 2 : Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.height / 2, r.width / 2);
        const n = Math.max(2, Math.floor(r.width / STEP));
        const surf = new Float32Array(n), cap = new Float32Array(n);
        const isDock = el.classList.contains("dock-glass");
        const small = r.height < 60;
        const maxH = (isDock ? 17 : isMoon ? Math.min(22, r.width * 0.075) : isCircle ? (r.width > 80 ? 24 : 12) : small ? Math.min(15, Math.max(9, r.width * 0.12)) : 18) * (coarse ? 0.75 : 1);
        const p1 = Math.random() * 6.28, p2 = Math.random() * 6.28, p3 = Math.random() * 6.28;
        const lump = (i: number) => 0.5 + 0.5 * (Math.sin(i * 0.19 + p1) * 0.55 + Math.sin(i * 0.47 + p2) * 0.3 + Math.sin(i * 1.13 + p3) * 0.15);
        for (let i = 0; i < n; i++) {
          const cx = (i + 0.5) * STEP;
          if (isCircle) {
            const R = r.width / 2, dx = cx - R;
            const k = Math.sqrt(Math.max(0, R * R - dx * dx));
            surf[i] = R - k;
            const slope = Math.abs(dx) / Math.max(0.001, k);
            cap[i] = maxH * Math.pow(Math.max(0, 1 - slope / 1.05), 0.75) * (0.8 + 0.2 * lump(i));
          } else {
            const e = Math.min(cx, r.width - cx);
            if (rad > 0 && e < rad) { const d = rad - e; surf[i] = rad - Math.sqrt(Math.max(0, rad * rad - d * d)); } else surf[i] = 0;
            cap[i] = maxH * smooth(0, Math.min(rad + 8, r.width * 0.22), e) * (0.62 + 0.38 * lump(i));
          }
        }
        let hm: Float32Array = new Float32Array(n);
        const prev = store.get(el);
        if (prev) {
          if (prev.w === n) hm = prev.hm;
          else for (let i = 0; i < n; i++) hm[i] = Math.min(cap[i], prev.hm[Math.min(prev.w - 1, Math.floor((i / n) * prev.w))]);
        } else {
          /* it has been snowing a while: everything starts with a light, uneven dusting */
          const ph = Math.random() * 10, amt = rand(0.4, 0.55);
          for (let i = 0; i < n; i++) hm[i] = cap[i] * amt * (0.65 + 0.35 * Math.sin(i * 0.21 + ph) * Math.sin(i * 0.067 + ph * 2));
        }
        let maxS = 0;
        for (let i = 0; i < n; i++) if (surf[i] > maxS && cap[i] > 0.2) maxS = surf[i];
        const pc = prev?.pc ?? document.createElement("canvas");
        pc.className = "snow-pile";
        const bw = Math.ceil(r.width) + 4, bh = Math.ceil(PAD + maxS + 6);
        if (pc.width !== Math.round(bw * pdpr) || pc.height !== Math.round(bh * pdpr)) {
          pc.width = Math.round(bw * pdpr); pc.height = Math.round(bh * pdpr);
          pc.style.width = bw + "px"; pc.style.height = bh + "px";
        }
        const layer = fixed ? fixLayer : docLayer;
        if (pc.parentNode !== layer) layer.appendChild(pc);
        const hidden = revealing(el);
        pc.style.visibility = hidden ? "hidden" : "";
        store.set(el, { w: n, hm, pc });
        const c: Collider = {
          el, fixed, x: r.left, y: fixed ? r.top : r.top + sy, w: r.width, h: r.height, vy: r.top,
          n, surf, cap, hm, hidden, dirty: true,
          acc: 0, maxH, pc, pg: pc.getContext("2d")!, bw, bh, bmpDirty: true, dead: false,
        };
        place(c);
        next.push(c);
      }
      /* drifts whose element is gone (route change, re-render) leave with it */
      const keep = new Set(next.map((c) => c.pc));
      for (const c of old) { c.dead = true; if (!keep.has(c.pc)) c.pc.remove(); }
      for (const el of [docLayer, fixLayer]) for (const ch of Array.from(el.children)) if (!keep.has(ch as HTMLCanvasElement)) ch.remove();
      cols = next;
      buildBuckets();
      ro?.disconnect();
      if (ro) { ro.observe(document.body); for (const c of cols) ro.observe(c.el); }
    };

    let mTimer = 0, mFirst = 0;
    const scheduleMeasure = (delay = 160) => {
      const now = performance.now();
      if (!mFirst) mFirst = now;
      clearTimeout(mTimer);
      const wait = now - mFirst > 1400 ? 0 : delay; /* never starve under constant DOM churn */
      mTimer = window.setTimeout(() => { mFirst = 0; measure(); }, wait);
    };
    /* observe() reports every target once right away: only a real size change
       re-measures (otherwise measure -> observe -> callback -> measure loops) */
    const seen = new WeakMap<Element, string>();
    const ro = "ResizeObserver" in window ? new ResizeObserver((es) => {
      let changed = false;
      for (const e of es) {
        const k = Math.round(e.contentRect.width) + "x" + Math.round(e.contentRect.height);
        if (seen.get(e.target) !== k) { if (seen.has(e.target)) changed = true; seen.set(e.target, k); }
      }
      if (changed) scheduleMeasure();
    }) : null;
    /* DOM churn re-measures; a pile whose element was just replaced (the
       projector swaps its slide) hides at once instead of floating there */
    let rvT = 0, teT = 0;
    const mo = new MutationObserver((ms) => {
      let child = false, rv = false;
      for (const m of ms) { if (m.type === "childList") child = true; else rv = true; }
      if (child) { for (const c of cols) if (!c.el.isConnected) c.pc.style.visibility = "hidden"; scheduleMeasure(450); }
      /* a reveal slides its element into place: show the pile once it lands
         (transitionend below), with a timer in case the transition is cut */
      if (rv) {
        for (const c of cols) if (!c.hidden && !c.fixed && revealing(c.el)) { c.hidden = true; c.pc.style.visibility = "hidden"; }
        clearTimeout(rvT); rvT = window.setTimeout(() => resync(), 1400);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-in"] });
    /* anything that moved a surface by transition/animation (reveals, hover
       lifts) re-reads positions once it settles - never per frame */
    const onSettle = (e: Event) => {
      const tg = e.target;
      if (!(tg instanceof Element) || tg.closest(".snow-piles")) return;
      for (const c of cols) if (tg === c.el || tg.contains(c.el)) { clearTimeout(teT); teT = window.setTimeout(() => resync(), 40); return; }
    };
    document.addEventListener("transitionend", onSettle, true);
    document.addEventListener("animationend", onSettle, true);

    /* x-buckets: a flake only tests the colliders under its column */
    const BW = 96;
    let buckets: Collider[][] = [];
    const buildBuckets = () => {
      const nb = Math.ceil((W + 2) / BW) + 1;
      buckets = Array.from({ length: nb }, () => []);
      for (const c of cols) {
        const b0 = Math.max(0, Math.floor(c.x / BW)), b1 = Math.min(nb - 1, Math.floor((c.x + c.w) / BW));
        for (let b = b0; b <= b1; b++) buckets[b].push(c);
      }
    };

    /* ------------------------------------------------------------ drift */
    const deposit = (c: Collider, x: number, amt: number) => {
      const i0 = Math.floor((x - c.x) / STEP);
      const wts = [0.05, 0.1, 0.17, 0.36, 0.17, 0.1, 0.05];
      for (let k = -3; k <= 3; k++) {
        const i = i0 + k;
        if (i < 0 || i >= c.n) continue;
        c.hm[i] = Math.min(c.cap[i], c.hm[i] + amt * wts[k + 3]);
      }
      c.dirty = true; c.bmpDirty = true;
    };

    const settle = (c: Collider, dt: number) => {
      const hm = c.hm, cap = c.cap, n = c.n;
      let any = false;
      const melt = dt * 0.008;
      for (let i = 0; i < n; i++) {
        let h = hm[i];
        if (h <= 0) continue;
        h -= melt * (0.6 + h * 0.12);
        if (i > 0 && i < n - 1) { /* soften: snow rounds off, it never stands in spikes */
          const avg = (hm[i - 1] + hm[i + 1]) * 0.5;
          if (h > avg) { const m = (h - avg) * 0.12; h -= m; hm[i - 1] = Math.min(cap[i - 1], hm[i - 1] + m * 0.5); hm[i + 1] = Math.min(cap[i + 1], hm[i + 1] + m * 0.5); }
        }
        if (i < n - 1) {
          const d = h - hm[i + 1];
          const rep = 0.9;
          if (d > rep) { const m = (d - rep) * 0.35; h -= m; hm[i + 1] = Math.min(cap[i + 1], hm[i + 1] + m); }
          else if (d < -rep) { const m = (-d - rep) * 0.35; hm[i + 1] -= m; h += m; }
        }
        hm[i] = h > 0.02 ? Math.min(cap[i], h) : 0;
        if (hm[i] > 0) any = true;
      }
      /* an edge that is full now and then sheds a small clump */
      if (any && Math.random() < dt * 0.25) {
        const left = Math.random() < 0.5;
        let i = left ? 0 : n - 1;
        while (i >= 0 && i < n && cap[i] < 0.5) i += left ? 1 : -1;
        if (i >= 0 && i < n && hm[i] > cap[i] * 0.85 && puffs.length < 60) {
          hm[i] *= 0.6;
          puffs.push({ x: c.x + i * STEP, y: (c.fixed ? c.y : c.y - scrollY) + c.surf[i] - hm[i], vx: rand(-6, 6), vy: rand(4, 14), r: rand(1, 1.8), life: 1.6 });
        }
      }
      c.dirty = any; c.bmpDirty = true;
    };

    /* Drift drawing into the element's own canvas: PAD above the surface for
       the pile, a little below for the contact shadow; drawn at y = PAD + surf - h. */
    const renderPile = (c: Collider) => {
      c.bmpDirty = false;
      const hm = c.hm, s = c.surf, n = c.n, g = c.pg;
      g.setTransform(pdpr, 0, 0, pdpr, 0, 0);
      g.clearRect(0, 0, c.bw, c.bh);
      let a = -1, b = -1, peak = 0;
      for (let i = 0; i < n; i++) if (hm[i] > 0.08) { if (a < 0) a = i; b = i; if (hm[i] > peak) peak = hm[i]; }
      if (a < 0) return;
      a = Math.max(0, a - 1); b = Math.min(n - 1, b + 1);
      const X = (i: number) => 2 + (i + 0.5) * STEP;
      const base = (i: number) => PAD + s[i] + Math.min(1.2, hm[i] * 0.3);
      const trace = (lift: number) => {
        g.beginPath();
        g.moveTo(X(a), base(a) + lift);
        let px0 = X(a), py0 = PAD + s[a] - hm[a] + lift;
        g.lineTo(px0, py0);
        for (let i = a + 1; i <= b; i++) {
          const x = X(i), y = PAD + s[i] - hm[i] + lift;
          g.quadraticCurveTo(px0, py0, (px0 + x) / 2, (py0 + y) / 2);
          px0 = x; py0 = y;
        }
        g.lineTo(px0, py0);
        for (let i = b; i >= a; i--) g.lineTo(X(i), base(i) + lift);
        g.closePath();
      };
      const top = PAD - peak;
      /* contact shadow under the drift */
      g.fillStyle = dark ? "rgba(10,12,26,0.5)" : "rgba(90,100,135,0.2)";
      trace(1.6); g.fill();
      /* body: bright crown shading to a cool, slightly blue underside */
      const grd = g.createLinearGradient(0, top, 0, PAD + 3);
      if (dark) { grd.addColorStop(0, "#ffffff"); grd.addColorStop(0.5, "#f1f4fb"); grd.addColorStop(0.85, "#d5dcec"); grd.addColorStop(1, "#c3cce0"); }
      else { grd.addColorStop(0, "#ffffff"); grd.addColorStop(0.6, "#f7f9fd"); grd.addColorStop(1, "#dbe2ee"); }
      g.fillStyle = grd;
      trace(0); g.fill();
      /* sparkle: a few bright grains along the crest */
      g.fillStyle = "rgba(255,255,255,0.95)";
      for (let i = a + 2; i < b - 1; i += 7) if (hm[i] > 3 && ((i * 7919) % 5) < 2) g.fillRect(X(i), PAD + s[i] - hm[i] + 1.5, 1, 1);
      /* lit rim */
      trace(0);
      g.strokeStyle = dark ? "rgba(255,255,255,0.9)" : "rgba(130,146,180,0.55)";
      g.lineWidth = dark ? 0.8 : 0.7; g.stroke();
    };

    /* ------------------------------------------------------------ loop */
    let physAcc = 0, wasScrolling = false;
    const resync = () => {
      let moved = false;
      for (const c of cols) {
        if (c.fixed || c.dead) continue;
        if (!c.el.isConnected) { c.hidden = true; c.pc.style.visibility = "hidden"; continue; }
        const r = c.el.getBoundingClientRect();
        if (Math.abs(r.width - c.w) > 3) { scheduleMeasure(0); return; }
        const y = r.top + window.scrollY;
        if (Math.abs(r.left - c.x) > 0.75 || Math.abs(y - c.y) > 0.75) { c.x = r.left; c.y = y; place(c); moved = true; }
        const hid = !c.el.isConnected || revealing(c.el);
        if (hid !== c.hidden) { c.hidden = hid; c.pc.style.visibility = hid ? "hidden" : ""; }
      }
      if (moved) buildBuckets();
    };
    const frame = (now: number) => {
      const dt = Math.min(0.06, last ? (now - last) / 1000 : 1 / 60);
      last = now; t += dt;

      /* adaptive budget: sustained slow frames shed flakes, recover slowly */
      ema = ema * 0.95 + dt * 0.05;
      if ((++fc & 63) === 0) {
        cv.dataset.fps = String(Math.round(1 / ema)); cv.dataset.n = String(flakes.length);
        pace();
        /* fixed UI (the dock) can move by transform, which no observer reports: re-read it about once a second */
        /* ...except while the dock is tucked away or sliding: its drift layer rides the same CSS transform */
        const dw = window as Window & { __dockT?: number; __dockHidden?: boolean };
        const dockMoving = Boolean(dw.__dockHidden) || now - (dw.__dockT ?? -1e9) < 700;
        if (!dockMoving) for (const c of cols) if (c.fixed) {
          const r = c.el.getBoundingClientRect();
          if (Math.abs(r.width - c.w) > 3) { scheduleMeasure(0); break; }
          if (Math.abs(r.left - c.x) > 0.5 || Math.abs(r.top - c.y) > 0.5) { c.x = r.left; c.y = r.top; place(c); }
          c.h = r.height;
        }
      }
      /* sustained slow frames shed flakes (they recover on the next resize) */
      if (ema > 1 / (fpsNow - 8)) { if (++slow > 45) { slow = 0; budget = Math.max(0.35, budget * 0.8); size(); } } else slow = Math.max(0, slow - 1);

      scrollY = window.scrollY;
      const dScroll = scrollY - lastScroll;
      lastScroll = scrollY;
      const scrolling = isScrolling(now) || Math.abs(dScroll) > 2;
      const steady = !scrolling;
      /* a scroll just ended: re-read where things are once (sticky bits,
         carousels and reveals can shift them); no layout reads while moving */
      if (scrolling) wasScrolling = true;
      else if (wasScrolling) { wasScrolling = false; resync(); }

      if (burstT > 0) { burstT -= dt; if (burstT <= 0) size(); }
      gustT -= dt;
      if (gustT <= 0) { gust = rand(-1, 1) * rand(18, 42); gustT = rand(7, 16); }
      gust *= Math.pow(0.55, dt);
      const wind = 6 + Math.sin(t * 0.071) * 13 + Math.sin(t * 0.23 + 1.3) * 7 + gust;

      ctx.clearRect(0, 0, W, H);

      /* drift physics at 8 Hz, on-screen surfaces only: settle, melt, and the
         steady snowfall that keeps them building up (fast for the first ~25 s).
         A drift redraws its own canvas only when its snow changed. */
      physAcc += dt;
      const doPhys = physAcc >= 1 / 8;
      const pdt = physAcc;
      if (doPhys) physAcc = 0;
      const rate = t < 25 ? 0.16 : 0.06;
      for (const c of cols) {
        c.vy = c.fixed ? c.y : c.y - scrollY;
        if (!doPhys || c.hidden) continue;
        if (c.vy + c.h < -40 || c.vy - 40 > H) continue; /* offscreen: frozen, costs nothing */
        c.acc += pdt * c.w * rate;
        while (c.acc >= 1) { c.acc -= 1; deposit(c, c.x + Math.random() * c.w, rand(1.2, 2.8)); }
        if (c.dirty) settle(c, pdt);
        if (c.bmpDirty) renderPile(c);
      }

      while (flakes.length < target) flakes.push(spawn(null, flakes.length > target * 0.6));
      if (flakes.length > target) flakes.length = target;

      let alpha = -1, spr = -1;
      for (let k = 0; k < flakes.length; k++) {
        const f = flakes[k];
        if (f.land) {
          f.life -= dt;
          if (f.life <= 0 || f.land.dead || scrolling) { spawn(f, true); continue; }
          const c = f.land, i = Math.min(c.n - 1, Math.max(0, Math.floor(f.ldx / STEP)));
          const y = c.vy + c.surf[i] - c.hm[i] - f.r * 0.35;
          const a = f.a * Math.min(1, f.life / 0.9);
          ctx.globalAlpha = a; alpha = a;
          ctx.drawImage(sprites[0], c.x + f.ldx - f.r, y - f.r, f.r * 2, f.r * 2);
          continue;
        }

        f.ph += f.sf * dt;
        let vx = wind * (0.35 + f.z * 0.65) + Math.cos(f.ph) * f.sw * 0.6;
        let vy = f.vy + Math.sin(f.ph * 1.7) * 3;
        if (px > -900 && f.z > 0.25) { /* the cursor stirs the air a little */
          const dx = f.x - px, dy = f.y - py, d2 = dx * dx + dy * dy;
          if (d2 < 8100) { const s = (1 - d2 / 8100) * 1.6; vx += dx * s + pvx * 0.25 * s; vy += dy * s * 0.6 + pvy * 0.2 * s; }
        }
        const py0 = f.y;
        f.x += vx * dt;
        f.y += vy * dt - dScroll * 0.12 * f.z; /* tiny parallax against scrolling */

        if (f.collide && vy > 0) {
          const bk = buckets[Math.floor(f.x / BW)] || [];
          for (let ci = 0; ci < bk.length; ci++) {
            const c = bk[ci];
            if (c.hidden || f.x < c.x || f.x >= c.x + c.w) continue;
            if (!c.fixed && !steady) continue;
            const i = Math.floor((f.x - c.x) / STEP);
            if (c.cap[i] <= 0.2) continue;
            const surfY = c.vy + c.surf[i] - c.hm[i];
            const foot = f.r * 0.5;
            if (py0 + foot <= surfY + 0.5 && f.y + foot >= surfY) {
              deposit(c, f.x, f.r * f.r * 1.6 + 0.8);
              f.land = c; f.ldx = f.x - c.x; f.life = rand(0.9, 1.8);
              break;
            }
          }
          if (f.land) continue;
        }

        if (f.y - f.r > H || f.x < -0.25 * W || f.x > 1.25 * W) { spawn(f, true); continue; }
        if (f.y + f.r < -60) continue;
        if (alpha !== f.a) { ctx.globalAlpha = f.a; alpha = f.a; }
        if (spr !== f.s) spr = f.s;
        const d = f.r * 2;
        ctx.drawImage(sprites[spr], f.x - f.r, f.y - f.r, d, d);
      }

      for (let k = puffs.length - 1; k >= 0; k--) {
        const p = puffs[k];
        p.life -= dt;
        if (p.life <= 0 || p.y > H + 10) { puffs.splice(k, 1); continue; }
        p.vy += 220 * dt; p.vx *= 0.985;
        p.x += p.vx * dt; p.y += p.vy * dt - dScroll;
        ctx.globalAlpha = Math.min(1, p.life * 1.4) * (dark ? 0.9 : 0.95);
        ctx.drawImage(sprites[0], p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      ctx.globalAlpha = 1;
      pvx *= 0.9; pvy *= 0.9;
    };

    /* 30 fps: a full-screen canvas damages the whole frame, so every update
       re-composites the page (glass blurs included); 30 halves that and
       snow reads just as smooth */
    const tk = subscribe(frame, 30);
    let running = false;
    const start = () => {
      if (running || off || document.hidden) return;
      running = true; last = 0; lastScroll = window.scrollY;
      document.documentElement.classList.add("fx-snow");
      docLayer.style.display = fixLayer.style.display = "";
      if (!frozen) tk.start();
    };
    const stop = () => { running = false; tk.stop(); document.documentElement.classList.remove("fx-snow"); };

    /* a press shakes the snow off what was pressed */
    const onDown = (e: PointerEvent) => {
      for (const c of cols) {
        if (e.clientX < c.x || e.clientX > c.x + c.w || e.clientY < c.vy - 14 || e.clientY > c.vy + c.h) continue;
        const i0 = Math.floor((e.clientX - c.x) / STEP), span = c.el.classList.contains("dock-glass") ? 26 : c.n;
        for (let i = Math.max(0, i0 - span); i < Math.min(c.n, i0 + span); i++) {
          const h = c.hm[i];
          if (h > 0.6 && puffs.length < 160 && Math.random() < 0.55) {
            puffs.push({ x: c.x + i * STEP, y: c.vy + c.surf[i] - h, vx: rand(-40, 40), vy: rand(-70, -10), r: rand(0.9, 2), life: rand(0.9, 1.5) });
          }
          c.hm[i] = h * 0.08;
        }
        c.dirty = true; c.bmpDirty = true;
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (px > -900) { pvx = (e.clientX - px) * 6; pvy = (e.clientY - py) * 6; }
      px = e.clientX; py = e.clientY;
    };
    const onLeave = () => { px = py = -999; };
    const onVis = () => { if (document.hidden) stop(); else start(); };
    const onResize = () => { size(); buildBuckets(); scheduleMeasure(); };
    const onTheme = () => { dark = document.documentElement.classList.contains("dark"); paintSprites(); for (const c of cols) renderPile(c); for (const f of flakes) if (!f.land) f.a = f.s === 2 ? f.a : (dark ? 0.35 + f.z * 0.55 : 0.45 + f.z * 0.5); };
    const onEgg = (e: Event) => {
      const d = (e as CustomEvent<{ burst?: boolean; freeze?: boolean }>).detail || {};
      if (d.burst && !frozen) {
        burstT = 4.5; size();
        gust = (Math.random() < 0.5 ? -1 : 1) * rand(60, 90); gustT = 5;
        for (let i = 0; i < 70 && flakes.length < target; i++) flakes.push(spawn(null, true));
      }
      if (d.freeze === true && !frozen) { frozen = true; tk.stop(); }
      else if (d.freeze === false && frozen) { frozen = false; last = 0; if (running) tk.start(); }
    };
    const onMotion = () => { if (mq.matches) { stop(); cv.classList.remove("is-on"); } else { start(); cv.classList.add("is-on"); } };

    paintSprites();
    size();
    measure();
    for (let i = 0; i < target; i++) flakes.push(spawn(null, false));
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("ar:theme", onTheme);
    window.addEventListener("ar:snow", onEgg);
    mq.addEventListener?.("change", onMotion);
    requestAnimationFrame(() => cv.classList.toggle("is-on", !off));
    start();

    const timers: number[] = [];
    api.current = {
      route: (p: string) => {
        off = OFF_PATHS.test(p);
        cv.classList.toggle("is-on", !off);
        if (off) { stop(); docLayer.style.display = fixLayer.style.display = "none"; return; }
        start();
        for (const d of [60, 700, 1600]) timers.push(window.setTimeout(measure, d));
      },
    };

    return () => {
      stop(); tk.dispose(); docLayer.remove(); fixLayer.remove(); mo.disconnect(); clearTimeout(rvT); clearTimeout(teT);
      document.removeEventListener("transitionend", onSettle, true);
      document.removeEventListener("animationend", onSettle, true); ro?.disconnect(); clearTimeout(mTimer); timers.forEach(clearTimeout);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("ar:theme", onTheme);
      window.removeEventListener("ar:snow", onEgg);
      mq.removeEventListener?.("change", onMotion);
      api.current = null;
    };
  }, []);

  useEffect(() => { api.current?.route(pathname); }, [pathname]);

  return <canvas ref={ref} className="snow-canvas" aria-hidden="true" data-snow="" />;
}
