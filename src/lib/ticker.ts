/**
 * One shared requestAnimationFrame loop for every animated layer (snow,
 * cover banner). Each subscriber asks for a frame rate; it runs on every
 * Nth display frame, counted on one shared frame counter, so layers at the
 * same rate update on the same frame and the page composites once, not
 * twice. The loop only runs while a subscriber is active and the tab is
 * visible.
 */
type Sub = { fn: (now: number) => void; fps: number; on: boolean };

const subs = new Set<Sub>();
let raf = 0, frame = 0, lastNow = 0, frameMs = 1000 / 60;

const loop = (now: number) => {
  raf = 0;
  if (lastNow) { const d = now - lastNow; if (d > 4 && d < 50) frameMs = frameMs * 0.9 + d * 0.1; }
  lastNow = now;
  frame++;
  let any = false;
  for (const s of subs) {
    if (!s.on) continue;
    any = true;
    const div = Math.max(1, Math.round(1000 / s.fps / frameMs));
    if (frame % div === 0) s.fn(now);
  }
  if (any && !document.hidden) raf = requestAnimationFrame(loop);
};

const kick = () => {
  if (raf || document.hidden) return;
  for (const s of subs) if (s.on) { lastNow = 0; raf = requestAnimationFrame(loop); return; }
};

if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick(); });

/* scroll state, from one passive listener: layers that do not need to move
   with the page (the banner) skip their frames while it scrolls, so a scroll
   frame is only the compositor moving already-painted layers */
let scrollUntil = 0;
if (typeof window !== "undefined") window.addEventListener("scroll", () => { scrollUntil = performance.now() + 140; }, { passive: true });
export const isScrolling = (now = performance.now()) => now < scrollUntil;

export type Ticker = { setFps: (fps: number) => void; start: () => void; stop: () => void; dispose: () => void };

export function subscribe(fn: (now: number) => void, fps = 60): Ticker {
  const s: Sub = { fn, fps, on: false };
  subs.add(s);
  return {
    setFps: (f) => { s.fps = f; },
    start: () => { if (!s.on) { s.on = true; kick(); } },
    stop: () => { s.on = false; },
    dispose: () => { s.on = false; subs.delete(s); },
  };
}
