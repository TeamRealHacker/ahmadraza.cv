"use client";

import { useEffect, useRef } from "react";

/**
 * GitHub contribution calendar drawn on ONE <canvas> instead of ~370 SVG
 * <rect>+<title> nodes (the old version was ~800 DOM nodes and ~100 KB of
 * RSC payload). Data arrives compact: a start date, one level digit per day
 * and a parallel count array. Colours are read from the legend swatches so the
 * palette stays in CSS (light/dark/accent), and it redraws on theme change.
 * Cells pop in column by column once on screen; reduced motion draws at once.
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CELL = 10;
const GAP = 3;
const STEP = CELL + GAP;
const LEFT = 26;
const TOP = 16;

type Props = { start: string; levels: string; counts: number[]; label: string };

function layout(start: string, n: number) {
  const first = new Date(start + "T00:00:00Z");
  const dow0 = first.getUTCDay();
  const months: { label: string; col: number }[] = [];
  let last = -1;
  for (let i = 0; i < n; i++) {
    const d = new Date(first.getTime() + i * 86400000);
    const col = Math.floor((i + dow0) / 7);
    const mo = d.getUTCMonth();
    if (mo !== last && d.getUTCDate() <= 7) { months.push({ label: MONTHS[mo], col }); last = mo; }
  }
  const cols = Math.floor((n - 1 + dow0) / 7) + 1;
  return { dow0, months, cols, first };
}

export function GhHeat({ start, levels, counts, label }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const tip = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = cv.current;
    const host = wrap.current;
    if (!canvas || !host) return;
    const n = levels.length;
    const { dow0, months, cols, first } = layout(start, n);
    const W = LEFT + cols * STEP;
    const H = TOP + 7 * STEP;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let colors: string[] = [];
    let label2 = "#888";
    let font = "9px ui-sans-serif, system-ui, sans-serif";
    let mode: "wait" | "anim" | "done" = reduce ? "done" : "wait";
    let t0 = 0;
    let raf = 0;
    let scale = 1;

    const readColors = () => {
      const card = host.closest(".gh-card") ?? document.body;
      colors = [0, 1, 2, 3, 4].map((l) => {
        const sw = card.querySelector<HTMLElement>(`.gh-legend .gh-l${l}`);
        return sw ? getComputedStyle(sw).backgroundColor : "#888";
      });
      const cs = getComputedStyle(host);
      label2 = cs.getPropertyValue("--faint").trim() || cs.color;
      font = `9px ${cs.fontFamily}`;
    };

    const draw = (now = performance.now()) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = label2;
      ctx.font = font;
      ctx.textBaseline = "alphabetic";
      for (const m of months) ctx.fillText(m.label, LEFT + m.col * STEP, 10);
      ([["Mon", 1], ["Wed", 3], ["Fri", 5]] as const).forEach(([l, r]) => ctx.fillText(l, 0, TOP + r * STEP + CELL - 1));
      if (mode === "wait") { raf = 0; return; } /* labels only until it scrolls in */
      const el = mode === "anim" ? now - t0 : Infinity;
      let busy = false;
      for (let i = 0; i < n; i++) {
        const k = i + dow0;
        const c = Math.floor(k / 7);
        const r = k % 7;
        let s = 1;
        if (el !== Infinity) {
          const p = Math.min(1, Math.max(0, (el - c * 14) / 420));
          if (p < 1) busy = true;
          /* back-out spring: overshoots a touch, settles at 1 */
          const q = p - 1;
          s = p <= 0 ? 0 : 1 + 2.2 * q * q * q + 1.2 * q * q;
        }
        if (s <= 0.01) continue;
        const x = LEFT + c * STEP;
        const y = TOP + r * STEP;
        const sz = CELL * s;
        const off = (CELL - sz) / 2;
        ctx.fillStyle = colors[Number(levels[i]) || 0];
        ctx.beginPath();
        ctx.roundRect(x + off, y + off, sz, sz, 2.5 * s);
        ctx.fill();
      }
      if (busy) raf = requestAnimationFrame(draw);
      else { raf = 0; mode = "done"; }
    };

    const size = () => {
      const w = canvas.clientWidth || W;
      scale = w / W;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(H * scale * dpr);
      if (!raf) draw();
    };

    readColors();
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    size();

    let io: IntersectionObserver | null = null;
    if (!reduce && "IntersectionObserver" in window) {
      io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io?.disconnect();
        mode = "anim";
        t0 = performance.now();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(draw);
      }, { threshold: 0.2 });
      io.observe(canvas);
    } else { mode = "done"; draw(); }

    const onTheme = () => requestAnimationFrame(() => { readColors(); if (!raf) draw(); });
    window.addEventListener("ar:theme", onTheme);

    /* hover tooltip: one absolutely positioned label, no React state */
    const onMove = (e: PointerEvent) => {
      const t = tip.current;
      if (!t) return;
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / scale - LEFT;
      const y = (e.clientY - r.top) / scale - TOP;
      const c = Math.floor(x / STEP);
      const row = Math.floor(y / STEP);
      const i = c * 7 + row - dow0;
      if (x < 0 || y < 0 || row > 6 || x % STEP > CELL || y % STEP > CELL || i < 0 || i >= n) { t.hidden = true; return; }
      const d = new Date(first.getTime() + i * 86400000);
      const cnt = counts[i] ?? 0;
      t.textContent = `${cnt === 0 ? "No" : cnt.toLocaleString("en-US")} contribution${cnt === 1 ? "" : "s"} on ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
      t.hidden = false;
      const hr = host.getBoundingClientRect();
      t.style.transform = `translate(${(r.left - hr.left + (LEFT + c * STEP + CELL / 2) * scale).toFixed(1)}px, ${(r.top - hr.top + (TOP + row * STEP) * scale - 6).toFixed(1)}px) translate(-50%, -100%)`;
    };
    const onLeave = () => { if (tip.current) tip.current.hidden = true; };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    return () => {
      ro.disconnect(); io?.disconnect(); cancelAnimationFrame(raf);
      window.removeEventListener("ar:theme", onTheme);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [start, levels, counts]);

  const cols = Math.floor((levels.length - 1 + new Date(start + "T00:00:00Z").getUTCDay()) / 7) + 1;
  const W = LEFT + cols * STEP;
  const H = TOP + 7 * STEP;
  return (
    <div ref={wrap} className="gh-heat">
      <canvas ref={cv} className="gh-cv" role="img" aria-label={label} width={W} height={H} style={{ aspectRatio: `${W} / ${H}` }} />
      <span ref={tip} className="gh-tip" hidden aria-hidden="true" />
    </div>
  );
}
