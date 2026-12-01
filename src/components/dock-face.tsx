"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

export type DockFaceHandle = { look: (dir: "l" | "r" | "c") => void; happy: (on: boolean) => void };

/* 12×12 pixel face. Every "pixel" is a 1×1 rect, drawn with crispEdges. */
const EYE_L = [[3, 4], [4, 4], [3, 5], [4, 5]];
const EYE_R = [[7, 4], [8, 4], [7, 5], [8, 5]];
const HAPPY_L = [[2, 5], [3, 4], [4, 5]];
const HAPPY_R = [[7, 5], [8, 4], [9, 5]];
const MOUTH = [[3, 7], [4, 8], [5, 8], [6, 8], [7, 8], [8, 7]];
const CHEEK = [[2, 7], [9, 7]];

const px = (list: number[][], cls?: string) =>
  list.map(([x, y]) => <rect key={`${cls ?? ""}${x}-${y}`} x={x} y={y} width="1" height="1" className={cls} />);

/**
 * The dock's home tile: a tiny pixel face that blinks and glances around on
 * an idle loop, follows the pointer along the dock and smiles when hovered.
 * Reduced motion = a still face. Pauses while the tab is hidden.
 */
export const DockFace = forwardRef<DockFaceHandle>(function DockFace(_, ref) {
  const host = useRef<HTMLSpanElement>(null);
  const following = useRef(false);

  useImperativeHandle(ref, () => ({
    look(dir) {
      following.current = dir !== "c";
      host.current?.setAttribute("data-look", dir);
    },
    happy(on) {
      host.current?.toggleAttribute("data-happy", on);
    },
  }), []);

  useEffect(() => {
    const el = host.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t = 0;
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => { const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
    const blink = (twice = false) => {
      el.setAttribute("data-blink", "");
      later(() => {
        el.removeAttribute("data-blink");
        if (twice) later(() => blink(false), 140);
      }, 120);
    };
    const step = () => {
      if (document.hidden) { t = window.setTimeout(step, 1500); return; }
      const r = Math.random();
      if (r < 0.45) blink(Math.random() < 0.25);
      else if (!following.current) {
        const dirs = ["l", "r", "u", "c"] as const;
        const d = dirs[Math.floor(Math.random() * dirs.length)];
        el.setAttribute("data-look", d);
        later(() => { if (!following.current) el.setAttribute("data-look", "c"); }, 700 + Math.random() * 900);
      }
      t = window.setTimeout(step, 1800 + Math.random() * 2600);
    };
    t = window.setTimeout(step, 1200);
    return () => { window.clearTimeout(t); timers.forEach((id) => window.clearTimeout(id)); };
  }, []);

  return (
    <span ref={host} className="dock-face" data-look="c" aria-hidden="true">
      <svg viewBox="0 0 12 12" shapeRendering="crispEdges" focusable="false">
        <g className="df-eyes">
          <g className="df-eye">{px(EYE_L)}</g>
          <g className="df-eye">{px(EYE_R)}</g>
        </g>
        <g className="df-happy">{px(HAPPY_L)}{px(HAPPY_R)}</g>
        <g className="df-mouth">{px(MOUTH)}</g>
        <g className="df-cheek">{px(CHEEK)}</g>
      </svg>
    </span>
  );
});
