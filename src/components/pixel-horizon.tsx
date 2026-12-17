"use client";

import { useEffect, useRef } from "react";

/**
 * Pixel planet horizon and pixel nebula. Each is one low-resolution canvas
 * (one canvas pixel = 3 or 4 CSS pixels, upscaled with image-rendering:
 * pixelated), painted once and again only when its box changes size
 * (ResizeObserver hands over the size, so nothing reads layout) or the theme
 * flips. Nothing animates.
 */

type Rgb = [number, number, number];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];
const pack = (r: number, g: number, b: number, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const PAL = {
  dark: { a: [12, 13, 28] as Rgb, b: [5, 6, 12] as Rgb, rim: [165, 180, 252] as Rgb, rock: [28, 30, 58] as Rgb, nebA: [99, 102, 241] as Rgb, nebB: [139, 92, 246] as Rgb, neb: 44 },
  light: { a: [74, 66, 144] as Rgb, b: [43, 37, 99] as Rgb, rim: [255, 214, 240] as Rgb, rock: [96, 86, 170] as Rgb, nebA: [244, 194, 230] as Rgb, nebB: [167, 139, 250] as Rgb, neb: 90 },
};
function hash(n: number) { n = Math.imul(n ^ (n >>> 13), 0x5bd1e995); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; }

function paintHorizon(ctx: CanvasRenderingContext2D, w: number, h: number, dark: boolean, glowPx: number) {
  const p = PAL[dark ? "dark" : "light"];
  const img = ctx.createImageData(w, h), buf = new Uint32Array(img.data.buffer);
  const cx = w / 2, sag = Math.max(10, Math.min(22, w * 0.045)), Rp = (cx * cx) / (2 * sag) + sag / 2, cy = glowPx + Rp;
  const rim = pack(...p.rim), rim2 = pack(...p.rim, 150);
  for (let x = 0; x < w; x++) {
    const dx = x + 0.5 - cx;
    const top = Math.round(cy - Math.sqrt(Math.max(0, Rp * Rp - dx * dx)));
    /* atmosphere: dithered rim-coloured pixels thinning out upward */
    for (let y = Math.max(0, top - glowPx); y < top; y++) {
      const d = (top - y) / glowPx, q = Math.pow(1 - d, 2.2) * 0.85;
      if (bayer(x, y) < q) buf[y * w + x] = pack(...p.rim, Math.round(40 + 120 * (1 - d)));
    }
    for (let y = Math.max(0, top); y < h; y++) {
      const k = y - top, i = y * w + x;
      if (k === 0) { buf[i] = rim; continue; }
      if (k === 1) { buf[i] = bayer(x, y) < 0.5 ? rim2 : pack(...p.a); continue; }
      /* planet body: two tones dithered top to bottom, a few pixel rocks and ridges */
      const f = Math.min(1, k / Math.max(8, h - top));
      const c = bayer(x, y) < f ? p.b : p.a;
      const rock = k > 3 && hash(x * 7349 + y * 131) < 0.006;
      buf[i] = rock ? pack(...p.rock) : pack(...c);
    }
  }
  ctx.putImageData(img, 0, 0);
}

function paintNebula(ctx: CanvasRenderingContext2D, w: number, h: number, dark: boolean) {
  const p = PAL[dark ? "dark" : "light"];
  const img = ctx.createImageData(w, h), buf = new Uint32Array(img.data.buffer);
  const blobs: [number, number, number, number, Rgb][] = [[0.18, 0.58, 0.4, 0.3, p.nebB], [0.84, 0.46, 0.44, 0.34, p.nebA], [0.5, 1.02, 0.6, 0.26, p.rim]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = 0, col: Rgb = p.nebA;
    for (const [bx, by, rx, ry, c] of blobs) {
      const dx = (x / w - bx) / rx, dy = (y / h - by) / ry, f = 1 - Math.sqrt(dx * dx + dy * dy);
      if (f > best) { best = f; col = c; }
    }
    if (best <= 0) continue;
    const th = bayer(x, y), v = best * 0.95;
    if (th < v) buf[y * w + x] = pack(...col, th < v * 0.45 ? p.neb : Math.round(p.neb * 0.5));
  }
  ctx.putImageData(img, 0, 0);
}

export function PixelHorizon({ className = "px-horizon", px = 3, glow = 18 }: { className?: string; px?: number; glow?: number }) {
  return <PixelCanvas className={className} px={px} kind="horizon" glow={glow} />;
}
export function PixelNebula({ className = "px-nebula", px = 4 }: { className?: string; px?: number }) {
  return <PixelCanvas className={className} px={px} kind="nebula" glow={0} />;
}

function PixelCanvas({ className, px, kind, glow }: { className: string; px: number; kind: "horizon" | "nebula"; glow: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const root = document.documentElement;
    let w = 0, h = 0, dark = root.classList.contains("dark"), raf = 0;
    const paint = () => {
      raf = 0;
      if (!w || !h) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      if (kind === "horizon") paintHorizon(ctx, w, h, dark, glow); else paintNebula(ctx, w, h, dark);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const ro = new ResizeObserver((es) => {
      const r = es[0].contentRect, nw = Math.max(1, Math.ceil(r.width / px)), nh = Math.max(1, Math.ceil(r.height / px));
      if (nw !== w || nh !== h) { w = nw; h = nh; queue(); }
    });
    ro.observe(cv);
    const mo = new MutationObserver(() => { const d = root.classList.contains("dark"); if (d !== dark) { dark = d; queue(); } });
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => { ro.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); };
  }, [px, kind, glow]);
  return <canvas ref={ref} className={className} width={1} height={1} aria-hidden="true" />;
}
