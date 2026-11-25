"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { TrashIcon, UndoIcon } from "./ui-icons";

type Pt = [number, number];
type Stroke = { color: string; size: number; pts: Pt[] };

const COLORS = [
  { name: "Ink", value: "ink" },
  { name: "Coral", value: "#ff5a5f" },
  { name: "Amber", value: "#ffb020" },
  { name: "Mint", value: "#22c55e" },
  { name: "Sky", value: "#0a84ff" },
  { name: "Violet", value: "#a855f7" },
];
const SIZES = [2, 4, 8];

/** Strokes live in page coordinates, per page, for this visit only. */
const store = new Map<string, Stroke[]>();

export function DrawLayer({ active, onExit }: { active: boolean; onExit: () => void }) {
  const pathname = usePathname();
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef<Stroke | null>(null);
  const [color, setColor] = useState(COLORS[0].value);
  const [size, setSize] = useState(SIZES[1]);
  const [count, setCount] = useState(0);
  const [glow, setGlow] = useState(0);

  const strokes = useCallback(() => {
    if (!store.has(pathname)) store.set(pathname, []);
    return store.get(pathname)!;
  }, [pathname]);

  const ink = () => getComputedStyle(document.documentElement).getPropertyValue("--fg").trim() || "#111";

  const paint = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.translate(-window.scrollX, -window.scrollY);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const all = current.current ? [...strokes(), current.current] : strokes();
    for (const s of all) {
      ctx.strokeStyle = s.color === "ink" ? ink() : s.color;
      ctx.lineWidth = s.size;
      const p = s.pts;
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      if (p.length === 1) ctx.lineTo(p[0][0] + 0.01, p[0][1]);
      for (let i = 1; i < p.length - 1; i++) {
        const mx = (p[i][0] + p[i + 1][0]) / 2;
        const my = (p[i][1] + p[i + 1][1]) / 2;
        ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my);
      }
      if (p.length > 1) ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
      ctx.stroke();
    }
  }, [strokes]);

  /* size to the viewport, repaint on scroll / resize / theme change */
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let raf = 0;
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(innerWidth * dpr);
      c.height = Math.round(innerHeight * dpr);
      c.style.width = `${innerWidth}px`;
      c.style.height = `${innerHeight}px`;
      paint();
    };
    const queue = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); };
    fit();
    setCount(strokes().length);
    addEventListener("resize", fit);
    addEventListener("scroll", queue, { passive: true });
    const mo = new MutationObserver(queue);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => { removeEventListener("resize", fit); removeEventListener("scroll", queue); mo.disconnect(); cancelAnimationFrame(raf); };
  }, [paint, strokes]);

  /* Siri-style edge glow each time draw mode turns on */
  useEffect(() => { if (active) setGlow((g) => g + 1); }, [active]);

  const undo = useCallback(() => { strokes().pop(); setCount(strokes().length); paint(); }, [paint, strokes]);
  const clear = () => { strokes().length = 0; setCount(0); paint(); };

  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [active, onExit, undo]);

  /* the cursor is the brush tip, dipped in the chosen colour */
  useEffect(() => {
    const paint = color === "ink" ? ink() : color;
    document.documentElement.style.setProperty("--brush-paint", paint);
    /* 22px cursor: slim brush, tip at bottom-left (hotspot 4,18) */
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22' viewBox='0 0 22 22'><g transform='rotate(45 11 11)'><rect x='9.6' y='-3' width='2.8' height='10' rx='1' fill='#b98a52' stroke='#5a3a18' stroke-width='.45'/><rect x='9.3' y='6.6' width='3.4' height='4' fill='#e2e3e7' stroke='#5f6168' stroke-width='.45'/><path d='M9.3 10.6h3.4c.2 3.6-.5 7.2-1.7 10.2-1.2-3-1.9-6.6-1.7-10.2z' fill='#2b2018' stroke='rgba(255,255,255,.55)' stroke-width='.4'/><path d='M9.7 15.4c.3 1.9.7 3.6 1.3 5.4.6-1.8 1-3.5 1.3-5.4z' fill='${paint}'/></g></svg>`;
    const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}") 4 18, crosshair`;
    if (canvas.current) canvas.current.style.cursor = url;
  }, [color, active]);

  const at = (e: React.PointerEvent): Pt => [e.clientX + window.scrollX, e.clientY + window.scrollY];

  return (
    <>
      <canvas
        ref={canvas}
        className={`draw-canvas${active ? " is-active" : ""}`}
        aria-hidden="true"
        onPointerDown={(e) => {
          if (!active) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          current.current = { color, size, pts: [at(e)] };
          paint();
        }}
        onPointerMove={(e) => {
          if (!current.current) return;
          const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
          for (const ev of events) current.current.pts.push([ev.clientX + window.scrollX, ev.clientY + window.scrollY]);
          paint();
        }}
        onPointerUp={() => {
          if (!current.current) return;
          strokes().push(current.current);
          current.current = null;
          setCount(strokes().length);
          paint();
        }}
        onPointerCancel={() => { current.current = null; paint(); }}
      />
      {active ? (
        <>
          <div key={glow} className="siri" aria-hidden="true" />
          <div className="draw-bar" role="toolbar" aria-label="Drawing tools">
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                className="draw-swatch"
                style={{ ["--sw" as string]: c.value === "ink" ? "var(--fg)" : c.value }}
                aria-label={c.name}
                aria-pressed={color === c.value}
                onClick={() => setColor(c.value)}
              />
            ))}
            <span className="draw-sep" aria-hidden="true" />
            {SIZES.map((s) => (
              <button key={s} type="button" className="draw-size" aria-label={`Brush ${s}px`} aria-pressed={size === s} onClick={() => setSize(s)}>
                <i style={{ width: s + 2, height: s + 2 }} />
              </button>
            ))}
            <span className="draw-sep" aria-hidden="true" />
            <button type="button" className="draw-tool" onClick={undo} disabled={!count} aria-label="Undo"><UndoIcon /><span>Undo</span></button>
            <button type="button" className="draw-tool" onClick={clear} disabled={!count} aria-label="Clear drawing"><TrashIcon /><span>Clear</span></button>
            <button type="button" className="draw-tool draw-done" onClick={onExit}>Done</button>
          </div>
        </>
      ) : null}
    </>
  );
}
