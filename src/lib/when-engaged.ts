/**
 * Runs `cb` once, on the visitor's first sign of life (pointer move, press,
 * scroll, wheel, key, touch) or `fallbackMs` after the page has loaded,
 * whichever is first (a fallback of 0 waits for the visitor only).
 * `inputOnly` skips pointer moves: it waits for the kinds of input that also
 * end Largest Contentful Paint (tap, click, key, scroll), so whatever appears
 * afterwards can never become the page's LCP element. For heavy flourishes (WebGL compile, third-party
 * scripts) that must never compete with the first paint or hydration.
 * Returns a cancel function.
 */
const ALL = ["pointermove", "pointerdown", "scroll", "wheel", "keydown", "touchstart"] as const;
const INPUT = ["pointerdown", "scroll", "wheel", "keydown", "touchstart"] as const;

export function whenEngaged(cb: () => void, fallbackMs: number, inputOnly = false): () => void {
  const EVENTS = inputOnly ? INPUT : ALL;
  let done = false, timer = 0;
  const off = () => {
    window.clearTimeout(timer);
    EVENTS.forEach((e) => window.removeEventListener(e, fire, true));
    window.removeEventListener("load", arm);
  };
  const fire = () => { if (done) return; done = true; off(); cb(); };
  const arm = () => { if (fallbackMs > 0) timer = window.setTimeout(fire, fallbackMs); };
  EVENTS.forEach((e) => window.addEventListener(e, fire, { capture: true, passive: true }));
  if (document.readyState === "complete") arm(); else window.addEventListener("load", arm, { once: true });
  return () => { done = true; off(); };
}
