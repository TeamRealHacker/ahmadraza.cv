"use client";

import { useEffect, useRef } from "react";

/**
 * Quiet indigo starfield behind /space. Three depth layers drift very slowly
 * and twinkle softly; a faint shooting star crosses every ~12 s. Colours come
 * from CSS (--sp-star, --sp-star-2) so light and dark both work. Pauses when
 * the tab is hidden; reduced motion draws one static frame.
 */
export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0;
    type Star = { x: number; y: number; r: number; d: number; p: number; s: number };
    let stars: Star[] = [];
    let shoot: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    let nextShoot = performance.now() + 6000;
    let c1 = "#4f46e5", c2 = "#818cf8";

    const readColors = () => {
      const cs = getComputedStyle(cv);
      c1 = cs.getPropertyValue("--sp-star").trim() || c1;
      c2 = cs.getPropertyValue("--sp-star-2").trim() || c2;
    };
    const seed = () => {
      const n = Math.round(Math.min(260, (w * h) / 5200));
      stars = Array.from({ length: n }, () => {
        const d = Math.random();
        return { x: Math.random() * w, y: Math.random() * h, r: 0.35 + d * 1.15, d, p: Math.random() * Math.PI * 2, s: 0.4 + Math.random() * 1.2 };
      });
    };
    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };
    const draw = (t: number) => {
      const dt = last ? Math.min(64, t - last) : 16;
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        if (!reduced) {
          s.y -= dt * 0.004 * (0.2 + s.d);
          if (s.y < -2) { s.y = h + 2; s.x = Math.random() * w; }
        }
        const tw = reduced ? 0.75 : 0.55 + 0.45 * Math.sin(t * 0.001 * s.s + s.p);
        ctx.globalAlpha = (0.18 + s.d * 0.6) * tw;
        ctx.fillStyle = s.d > 0.72 ? c2 : c1;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduced) {
        if (!shoot && t > nextShoot) {
          shoot = { x: Math.random() * w * 0.7 + w * 0.2, y: Math.random() * h * 0.35, vx: -0.55, vy: 0.22, life: 1 };
        }
        if (shoot) {
          const len = 90;
          const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * len, shoot.y - shoot.vy * len);
          g.addColorStop(0, c2); g.addColorStop(1, "transparent");
          ctx.globalAlpha = 0.5 * shoot.life;
          ctx.strokeStyle = g; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(shoot.x, shoot.y); ctx.lineTo(shoot.x - shoot.vx * len, shoot.y - shoot.vy * len); ctx.stroke();
          shoot.x += shoot.vx * dt; shoot.y += shoot.vy * dt; shoot.life -= dt / 1400;
          if (shoot.life <= 0) { shoot = null; nextShoot = t + 9000 + Math.random() * 8000; }
        }
      }
      ctx.globalAlpha = 1;
    };
    const loop = (t: number) => { draw(t); raf = requestAnimationFrame(loop); };
    const start = () => { if (!raf && !reduced && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    readColors(); size();
    if (reduced) draw(0); else start();
    const ro = new ResizeObserver(() => { size(); if (reduced) draw(0); });
    ro.observe(cv);
    const onVis = () => (document.hidden ? stop() : start());
    const theme = new MutationObserver(() => { readColors(); if (reduced) draw(0); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", onVis);
    return () => { stop(); ro.disconnect(); theme.disconnect(); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  return <canvas ref={ref} className="sp-stars" aria-hidden="true" />;
}
