"use client";

import { useEffect, useRef } from "react";

/**
 * The pixel moon. One 126×126 canvas, upscaled by the compositor with
 * image-rendering: pixelated, so a 70-pixel disk reads as chunky pixel art at
 * any size. Inside it: a dithered, slowly turning moon (or a pixel earth, for
 * the "earth" egg), a 1-pixel glow ring, an ASCII corona drawn in a 3×5 pixel
 * font from the ramp " .:-=+*#%@" with a shimmering scanline, a limb glint and
 * a few twinkling pixel stars.
 *
 * Cost: the textures and the sphere lookup are built once, the first time the
 * moon comes near the viewport. After that a frame is a few thousand array
 * reads and one putImageData of a 126×126 bitmap, at 12 frames a second, and
 * only while the moon is on screen, the tab is visible and motion is allowed.
 * No layout reads, no rAF loop, no backdrop-filter.
 */

const D = 70; /* disk diameter, in moon pixels */
const S = 126; /* canvas size: 1.8 × D, the wrapper's inset:-40% */
const R = D / 2;
const C = S / 2;
const FPS = 12;
const TW = 192, TH = 96; /* texture size (equirectangular) */

type Rgba = [number, number, number, number];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];
const hex = (h: string, a = 255): Rgba => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), a];
/* little-endian RGBA packed into a Uint32 */
const pack = ([r, g, b, a]: Rgba) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;

type Theme = {
  moon: number[]; glow: [number, number]; glyph: [number, number, number]; star: number; earthGlow: [number, number];
};
const THEMES: Record<"dark" | "light", Theme> = {
  dark: {
    moon: ["#0e0c22", "#1c1842", "#2c2766", "#443d90", "#6a62bd", "#9993e0", "#cdc9fb", "#f4f3ff"].map((h) => pack(hex(h))),
    glow: [pack([150, 140, 255, 190]), pack([129, 118, 240, 90])],
    glyph: [pack([112, 102, 214, 150]), pack([176, 170, 255, 225]), pack([238, 238, 255, 255])],
    star: pack([232, 234, 255, 255]),
    earthGlow: [pack([120, 190, 255, 200]), pack([96, 150, 240, 100])],
  },
  light: {
    moon: ["#6a5fb4", "#8278c8", "#9d94da", "#b9b1e8", "#d3cdf4", "#e7e3fb", "#f6f4ff", "#ffffff"].map((h) => pack(hex(h))),
    glow: [pack([255, 255, 255, 215]), pack([255, 246, 252, 120])],
    glyph: [pack([255, 255, 255, 120]), pack([255, 255, 255, 215]), pack([255, 236, 248, 255])],
    star: pack([255, 255, 255, 255]),
    earthGlow: [pack([210, 236, 255, 220]), pack([180, 214, 255, 120])],
  },
};
const P = (a: string[]) => a.map((h) => pack(hex(h)));
const EARTH = {
  ocean: P(["#06102e", "#0b1d4d", "#12317a", "#1c4ea6", "#2f72cf", "#5a9ff0"]),
  land: P(["#0a1e16", "#133a24", "#1f5c33", "#35823c", "#62a845", "#a6cc6a"]),
  sand: P(["#2a1f12", "#4e3a20", "#806030", "#b08a48", "#d6b46c", "#efd79a"]),
  ice: P(["#2c3354", "#5b6690", "#98a2c9", "#cfd5f0", "#eef1ff", "#ffffff"]),
};

/* 3×5 glyphs for the ASCII ramp, rows top to bottom, 3 bits each */
const RAMP = " .:-=+*#%@";
const GLYPHS = [
  [0, 0, 0, 0, 0], [0, 0, 0, 0, 2], [0, 2, 0, 2, 0], [0, 0, 7, 0, 0], [0, 7, 0, 7, 0],
  [0, 2, 7, 2, 0], [0, 5, 2, 5, 0], [5, 7, 5, 7, 5], [5, 1, 2, 4, 5], [7, 5, 7, 4, 7],
];

/* ---------------------------------------------------------------- noise */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function lattice(seed: number, period: number) {
  const r = rng(seed);
  const g = new Float32Array(period * 64);
  for (let i = 0; i < g.length; i++) g[i] = r();
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const px = (i: number) => ((i % period) + period) % period, py = (j: number) => Math.min(63, Math.max(0, j));
    const a = g[py(yi) * period + px(xi)], b = g[py(yi) * period + px(xi + 1)];
    const c = g[py(yi + 1) * period + px(xi)], d = g[py(yi + 1) * period + px(xi + 1)];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
/** Fractal noise that wraps around in x (the texture is a whole sphere). */
function fbm(seed: number, base: number, oct: number) {
  const layers = Array.from({ length: oct }, (_, o) => lattice(seed + o * 101, base << o));
  return (u: number, v: number) => {
    let s = 0, a = 0.5, n = 0;
    for (let o = 0; o < oct; o++) { s += layers[o](u * (base << o), v * (base << o) * 0.5) * a; n += a; a *= 0.5; }
    return s / n;
  };
}

/* ---------------------------------------------------------------- textures */
function moonTexture() {
  const t = new Float32Array(TW * TH);
  const n = fbm(7, 6, 4), maria = fbm(31, 3, 3);
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const u = x / TW, v = y / TH;
    let h = 0.62 + (n(u, v) - 0.5) * 0.36;
    const m = maria(u, v);
    if (m < 0.47) h -= 0.2 * Math.min(1, (0.47 - m) * 7);
    t[y * TW + x] = h;
  }
  /* craters: a dark bowl, a lit far wall, a bright rim (light comes from the upper right) */
  const r = rng(1999);
  for (let k = 0; k < 64; k++) {
    const cx = r() * TW, cy = 10 + r() * (TH - 20), rad = k < 6 ? 7 + r() * 6 : 1.6 + r() * r() * 6;
    const x0 = Math.floor(cx - rad * 1.4), x1 = Math.ceil(cx + rad * 1.4), y0 = Math.max(0, Math.floor(cy - rad * 1.4)), y1 = Math.min(TH - 1, Math.ceil(cy + rad * 1.4));
    for (let y = y0; y <= y1; y++) for (let xx = x0; xx <= x1; xx++) {
      const dx = xx + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy) / rad;
      const i = y * TW + ((xx % TW) + TW) % TW;
      if (d < 1) {
        const dot = (dx * 0.7 - dy * 0.7) / rad;
        t[i] += -0.2 * (1 - d * d) + 0.16 * Math.max(0, -dot) - 0.1 * Math.max(0, dot);
      } else if (d < 1.3) t[i] += 0.13 * (1 - (d - 1) / 0.3);
    }
  }
  return t;
}
/** Earth: 0 ocean, 1 land, 2 sand, 3 ice; plus a cloud mask. */
function earthTexture() {
  const cls = new Uint8Array(TW * TH), elev = new Float32Array(TW * TH), cloud = new Float32Array(TW * TH);
  const n = fbm(404, 4, 5), dry = fbm(77, 3, 3), cl = fbm(913, 5, 4);
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const u = x / TW, v = y / TH, i = y * TW + x, lat = Math.abs(v - 0.5) * 2;
    const e = n(u, v);
    elev[i] = e;
    if (lat > 0.84 || (lat > 0.72 && e > 0.5)) cls[i] = 3;
    else if (e > 0.53) cls[i] = lat < 0.45 && dry(u, v) > 0.56 ? 2 : 1;
    else cls[i] = 0;
    const c = cl(u, v * 1.6);
    cloud[i] = c > 0.6 ? Math.min(1, (c - 0.6) * 6) : 0;
  }
  return { cls, elev, cloud };
}

/* ---------------------------------------------------------------- the renderer */
type Look = { world: "moon" | "earth"; crack: boolean };

function makeRenderer(ctx: CanvasRenderingContext2D) {
  const img = ctx.createImageData(S, S);
  const buf = new Uint32Array(img.data.buffer);

  /* sphere lookup for every disk pixel: texture column offset, row, light */
  const lx = 0.62, ly = -0.5, lz = 0.6, ll = Math.hypot(lx, ly, lz);
  const disk: { i: number; col: number; row: number; shade: number; th: number; limb: number }[] = [];
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
    const nx = (x + 0.5 - R) / R, ny = (y + 0.5 - R) / R, q = nx * nx + ny * ny;
    if (q > 1) continue;
    const nz = Math.sqrt(1 - q);
    const lat = Math.asin(ny), lon = Math.atan2(nx, nz);
    const lam = Math.max(0, (nx * lx + ny * ly + nz * lz) / ll);
    const px = x + (C - R), py = y + (C - R);
    disk.push({ i: py * S + px, col: (lon / (Math.PI * 2)) * TW, row: Math.min(TH - 1, Math.floor((lat / Math.PI + 0.5) * TH)), shade: 0.05 + lam * 1.02, th: bayer(px, py), limb: q });
  }
  /* glow ring + corona cells */
  const ring: { i: number; k: number; th: number; side: number }[] = [];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - C, dy = y + 0.5 - C, d = Math.hypot(dx, dy);
    if (d >= R && d < R + 3) ring.push({ i: y * S + x, k: d < R + 1.5 ? 0 : 1, th: bayer(x, y), side: 0.5 + 0.5 * ((dx * 0.78 - dy * 0.62) / d) });
  }
  const cells: { x: number; y: number; base: number; ang: number; seed: number }[] = [];
  for (let gy = 0; gy < 21; gy++) for (let gx = 0; gx < 31; gx++) {
    const x = 1 + gx * 4, y = gy * 6, cx = x + 1.5 - C, cy = y + 2.5 - C, d = Math.hypot(cx, cy);
    if (d < R + 5 || d > R + 22) continue;
    const side = 0.5 + 0.5 * ((cx * 0.78 - cy * 0.62) / d); /* brighter toward the light */
    const base = Math.pow(1 - (d - R - 5) / 17, 1.25) * (0.5 + 0.5 * side);
    cells.push({ x, y, base, ang: Math.atan2(cy, cx), seed: (gx * 7919 + gy * 104729) % 997 });
  }
  const sparkles = [[14, 20, 0], [108, 30, 1.7], [22, 104, 3.1], [111, 98, 4.4], [64, 8, 2.3], [6, 62, 5.2]];

  let moonTex: Float32Array | null = null;
  let earth: ReturnType<typeof earthTexture> | null = null;

  const crackPts = [[36, 31], [30, 22], [27, 12], [36, 31], [45, 27], [51, 17], [36, 31], [38, 41], [34, 49], [35, 58], [36, 31], [26, 35], [17, 41], [45, 27], [50, 32], [34, 49], [28, 52]];
  const crackSet = new Map<number, number>();
  for (let s = 0; s + 1 < crackPts.length; s++) {
    const [x0, y0] = crackPts[s], [x1, y1] = crackPts[s + 1];
    if (s === 2 || s === 5 || s === 9 || s === 12 || s === 14) continue; /* jumps between branches */
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let j = 0; j <= n; j++) {
      const x = Math.round(x0 + ((x1 - x0) * j) / n) + (C - R), y = Math.round(y0 + ((y1 - y0) * j) / n) + (C - R);
      crackSet.set(y * S + x, 1);
      if (!crackSet.has(y * S + x + 1)) crackSet.set(y * S + x + 1, 2);
    }
  }

  return function draw(frame: number, look: Look, th: Theme) {
    buf.fill(0);
    const t = frame / FPS;

    /* ascii corona */
    const scanY = ((t * 26) % (S + 40)) - 20;
    const [gDim, gHi, gScan] = th.glyph;
    for (const c of cells) {
      const wave = 0.5 + 0.5 * Math.sin(c.ang * 3 - t * 0.9);
      const sd = (c.y + 2.5 - scanY) / 7, scan = Math.exp(-sd * sd);
      const flick = ((c.seed + Math.floor(t * 3) * 37) % 41) === 0 ? 0.35 : 0;
      let v = c.base * (0.45 + 0.55 * wave) + scan * 0.5 * Math.sqrt(c.base) + flick * c.base;
      v = Math.min(0.999, v);
      const gi = Math.floor(v * RAMP.length);
      if (gi <= 0) continue;
      const g = GLYPHS[gi], col = scan > 0.55 ? gScan : gi >= 6 ? gHi : gDim;
      for (let r = 0; r < 5; r++) {
        const bits = g[r];
        if (!bits) continue;
        const o = (c.y + r) * S + c.x;
        if (bits & 4) buf[o] = col;
        if (bits & 2) buf[o + 1] = col;
        if (bits & 1) buf[o + 2] = col;
      }
    }
    /* twinkling pixel stars */
    for (const [x, y, ph] of sparkles) {
      const b = Math.sin(t * 1.4 + ph);
      if (b < 0.2) continue;
      const o = y * S + x;
      buf[o] = th.star;
      if (b > 0.75) { buf[o - 1] = buf[o + 1] = buf[o - S] = buf[o + S] = th.glyph[1]; }
    }

    /* glow ring (dithered, brighter on the lit side) */
    const glow = look.world === "earth" ? th.earthGlow : th.glow;
    for (const p of ring) {
      const lim = p.k === 0 ? 0.25 + 0.7 * p.side : 0.1 + 0.4 * p.side;
      if (p.th < lim) buf[p.i] = glow[p.k];
    }

    /* the sphere */
    const jolt = look.crack && frame % 30 < 4 ? (frame % 2 ? 1 : -1) : 0;
    if (look.world === "moon") {
      moonTex ??= moonTexture();
      const rot = t * 1.3, pal = th.moon, top = pal.length - 1;
      for (const p of disk) {
        const col = (((Math.floor(p.col + rot) % TW) + TW) % TW);
        const a = moonTex[p.row * TW + col];
        let v = Math.pow(a * p.shade * 1.3, 0.85);
        if (p.limb > 0.9) v *= 0.92; /* a touch of limb darkening */
        const lv = Math.max(0, Math.min(top, Math.floor(v * top + p.th)));
        buf[p.i + jolt] = pal[lv];
      }
    } else {
      earth ??= earthTexture();
      const rot = t * 4, crot = t * 5.6;
      const pals = [EARTH.ocean, EARTH.land, EARTH.sand, EARTH.ice];
      for (const p of disk) {
        const col = (((Math.floor(p.col + rot) % TW) + TW) % TW), i = p.row * TW + col;
        const ccol = (((Math.floor(p.col + crot) % TW) + TW) % TW);
        const cl = earth.cloud[p.row * TW + ccol];
        let pal = pals[earth.cls[i]], v = p.shade * (earth.cls[i] === 0 ? 0.62 + earth.elev[i] * 0.5 : 0.78 + earth.elev[i] * 0.3);
        if (cl > p.th * 0.9) { pal = EARTH.ice; v = p.shade * (0.75 + cl * 0.25); }
        const top = pal.length - 1;
        buf[p.i + jolt] = pal[Math.max(0, Math.min(top, Math.floor(v * top + p.th)))];
      }
    }

    /* limb glint: a 4-point pixel star that breathes on the upper-right limb */
    const gb = Math.sin(t * 1.1);
    if (gb > 0.1) {
      const gx = Math.round(C + R * 0.64), gy = Math.round(C - R * 0.72), L = 1 + Math.round(gb * 3);
      for (let k = -L; k <= L; k++) { buf[gy * S + gx + k] = th.star; buf[(gy + k) * S + gx] = th.star; }
    }

    /* the crack (the moon-click egg) */
    if (look.crack) for (const [i, k] of crackSet) buf[i + jolt] = k === 1 ? th.moon[0] : th.moon[th.moon.length - 1];

    ctx.putImageData(img, 0, 0);
  };
}

/**
 * <PixelMoon /> draws into its own canvas and watches the nearest element
 * carrying data-world / data-crack (the footer's moon button) for the eggs.
 */
export function PixelMoon({ className = "px-moon" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const root = document.documentElement;
    const host = cv.parentElement?.querySelector<HTMLElement>("[data-world]") ?? null;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let draw: ReturnType<typeof makeRenderer> | null = null;
    let frame = 0, timer = 0, near = false, onScreen = false;
    const look = (): Look => ({ world: host?.dataset.world === "earth" ? "earth" : "moon", crack: !!host?.hasAttribute("data-crack") });
    const theme = () => THEMES[root.classList.contains("dark") ? "dark" : "light"];
    const paint = () => { draw ??= makeRenderer(ctx); draw(frame, look(), theme()); };
    const running = () => onScreen && !reduced && !document.hidden && !root.classList.contains("egg-freeze");
    const tick = () => {
      timer = 0;
      if (!running()) return;
      frame++;
      paint();
      timer = window.setTimeout(tick, 1000 / FPS);
    };
    const kick = () => { if (!timer && running()) timer = window.setTimeout(tick, 1000 / FPS); };

    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        onScreen = e.isIntersecting;
        if (onScreen && !near) { near = true; paint(); }
        kick();
      }
    }, { rootMargin: "120px 0px" });
    io.observe(cv);
    /* theme flips and the eggs repaint at once, even when paused */
    const mo = new MutationObserver(() => { if (near) paint(); kick(); });
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    if (host) mo.observe(host, { attributes: true, attributeFilter: ["data-world", "data-crack"] });
    const vis = () => kick();
    document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); mo.disconnect(); document.removeEventListener("visibilitychange", vis); window.clearTimeout(timer); };
  }, []);
  return <canvas ref={ref} className={className} width={S} height={S} aria-hidden="true" />;
}
