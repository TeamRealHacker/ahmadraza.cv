"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { play, warm } from "@/lib/sound";

/**
 * RIFT — the route-change transition.
 *
 *   click ─► blocks sweep in from the click point (canvas, ~240 ms)
 *         ─► the destination's name types in the middle
 *         ─► router.push() fires while the cover closes (route is prefetched)
 *         ─► as soon as the new route has rendered, blocks dissolve (~260 ms)
 *
 * Whole thing ≈ 600–700 ms. One full-screen <canvas>, one rAF loop that only
 * runs during a transition, no React state per frame. Navigation is never held
 * back by the animation for longer than the cover takes to close, and the
 * cover never waits for more than 3 s on a slow network.
 *
 * Skipped entirely for: reduced motion, modified clicks (new tab etc.),
 * target/download links, external links, same-page/hash links, the résumé
 * viewer link, the hidden rooms, and anything marked data-no-rift.
 * Tweak timings in T below; see docs/RIFT-TRANSITION.md.
 */
const T = {
  inSpread: 170, // ms: how long the sweep takes to cross the screen
  inJitter: 70, // ms: random stagger per block on the way in
  inDur: 120, // ms: one block growing to full size
  push: 190, // ms after click: start the navigation (cover ~90% closed)
  nameAt: 140, // ms: the name starts typing (cover is mostly closed by then)
  hold: 400, // ms after click: earliest moment the dissolve may start
  outJitter: 170, // ms: random stagger on the way out
  outDur: 95, // ms: one block shrinking away
  maxWait: 3000, // ms: dissolve anyway if the route is still loading
};

const NAMES: Record<string, string> = {
  "/": "Home", "/work": "Work", "/experience": "Experience", "/about": "About", "/life": "Life",
  "/contact": "Contact", "/socials": "Socials", "/space": "Space", "/resume": "Résumé",
};
const SKIP = /^\/(admin|vault|resume)(\/|$)/;

const titleCase = (slug: string) => slug.split(/[-_]/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

function nameFor(path: string, a: HTMLAnchorElement): string {
  const explicit = a.dataset.riftName;
  if (explicit) return explicit;
  if (NAMES[path]) return NAMES[path];
  const label = (a.getAttribute("aria-label") || "").replace(/\s*(case study|—.*)$/i, "").trim();
  if (label && label.length <= 28) return label;
  const text = (a.textContent || "").replace(/\s+/g, " ").replace(/[→↗]/g, "").trim();
  if (text && text.length <= 28) return text;
  const last = path.split("/").filter(Boolean).pop() ?? "";
  return titleCase(last) || "Home";
}

type Cell = { x: number; y: number; din: number; dout: number; c: string };

export function Rift() {
  const router = useRouter();
  const pathname = usePathname();
  const host = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const run = useRef({
    active: false, t0: 0, raf: 0, target: "", ready: false, outAt: 0, pushed: false,
    cells: [] as Cell[], cs: 0, W: 0, H: 0, href: "", timer: 0,
  });
  const path = useRef(pathname);

  /* the new route rendered → allow the dissolve */
  useEffect(() => {
    path.current = pathname;
    const r = run.current;
    if (r.active && pathname === r.target) r.ready = true;
  }, [pathname]);

  useEffect(() => {
    const canvas = cv.current;
    const root = host.current;
    if (!canvas || !root) return;
    const html = document.documentElement;

    const palette = () => {
      const cs = getComputedStyle(html);
      const bg = cs.getPropertyValue("--bg").trim() || "#0b0b0c";
      const dark = html.classList.contains("dark");
      /* near-bg tones with a whisper of variation; no neon, no saturated pops */
      return dark
        ? [bg, "#0e0e10", "#111113", "#141417", "#101014", "#16161b"]
        : [bg, "#f4f4f2", "#efefec", "#f7f7f5", "#ebebe8", "#e6e6ec"];
    };

    const layout = (cx: number, cy: number) => {
      const r = run.current;
      const W = window.innerWidth;
      const H = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.ceil(W * dpr);
      canvas.height = Math.ceil(H * dpr);
      const ctx = canvas.getContext("2d");
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cs = Math.max(26, Math.round(Math.min(W, H) / 14));
      const cols = Math.ceil(W / cs);
      const rows = Math.ceil(H / cs);
      const maxD = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) || 1;
      const pal = palette();
      const cells: Cell[] = [];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = i * cs;
          const y = j * cs;
          const d = Math.hypot(x + cs / 2 - cx, y + cs / 2 - cy) / maxD;
          const rnd = Math.random();
          cells.push({
            x, y,
            din: d * T.inSpread + rnd * T.inJitter,
            dout: Math.random() * T.outJitter,
            c: pal[rnd < 0.55 ? 0 : 1 + Math.floor(Math.random() * (pal.length - 1))],
          });
        }
      }
      Object.assign(r, { cells, cs, W, H });
    };

    const easeOut = (p: number) => 1 - (1 - p) * (1 - p) * (1 - p);
    const easeIn = (p: number) => p * p;

    const finish = () => {
      const r = run.current;
      cancelAnimationFrame(r.raf);
      window.clearTimeout(r.timer);
      r.active = false; r.raf = 0;
      root.dataset.state = "idle";
      html.removeAttribute("data-rift");
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, r.W, r.H);
      if (label.current) label.current.textContent = "";
    };

    const frame = (now: number) => {
      const r = run.current;
      const ctx = canvas.getContext("2d");
      if (!ctx || !r.active) return;
      const t = now - r.t0;
      if (!r.pushed && t >= T.push) {
        r.pushed = true;
        router.push(r.href);
      }
      if (!r.outAt) {
        const late = t >= T.maxWait;
        if ((r.ready && t >= T.hold) || late) {
          r.outAt = t;
          root.dataset.state = "out";
          html.removeAttribute("data-rift"); // page animations (typing, page-in) start now
        }
      }
      ctx.clearRect(0, 0, r.W, r.H);
      const cs = r.cs;
      let alive = false;
      if (!r.outAt) {
        let full = true;
        for (const c of r.cells) {
          const p = Math.min(1, Math.max(0, (t - c.din) / T.inDur));
          if (p < 1) full = false;
          if (p <= 0) continue;
          const s = easeOut(p);
          const sz = (cs + 1) * s;
          ctx.fillStyle = c.c;
          ctx.fillRect(c.x + (cs - sz) / 2, c.y + (cs - sz) / 2, sz, sz);
        }
        if (full) root.dataset.state = "hold";
        alive = true;
      } else {
        const to = t - r.outAt;
        for (const c of r.cells) {
          const p = Math.min(1, Math.max(0, (to - c.dout) / T.outDur));
          if (p >= 1) continue;
          alive = true;
          const s = 1 - easeIn(p);
          const sz = (cs + 1) * s;
          ctx.fillStyle = c.c;
          ctx.fillRect(c.x + (cs - sz) / 2, c.y + (cs - sz) / 2, sz, sz);
        }
      }
      if (alive) r.raf = requestAnimationFrame(frame);
      else finish();
    };

    const typeName = (name: string, to: string) => {
      const el = label.current;
      if (!el) return;
      el.textContent = "";
      const cap = document.createElement("span");
      cap.className = "rift-path";
      cap.textContent = `ahmadraza.cv${to === "/" ? "" : to}`;
      const big = document.createElement("span");
      big.className = "rift-name tt";
      const chars = Array.from(name);
      const step = Math.max(18, Math.min(34, Math.round(230 / Math.max(1, chars.length))));
      big.style.setProperty("--tt-step", `${step}ms`);
      big.style.setProperty("--tt-d", `${T.nameAt}ms`);
      chars.forEach((ch, i) => {
        const s = document.createElement("span");
        s.className = "tt-c";
        s.style.setProperty("--i", String(i));
        s.textContent = ch;
        big.appendChild(s);
      });
      el.append(cap, big);
    };

    const start = (href: string, to: string, name: string, cx: number, cy: number) => {
      const r = run.current;
      layout(cx, cy);
      typeName(name, to);
      Object.assign(r, { active: true, t0: performance.now(), target: to, ready: false, outAt: 0, pushed: false, href });
      root.dataset.state = "in";
      html.setAttribute("data-rift", "");
      /* from now on this is a client navigation: page titles may type in (first load paints them instantly, see globals.css) */
      html.setAttribute("data-nav", "");
      play("rift");
      router.prefetch(href);
      cancelAnimationFrame(r.raf);
      r.raf = requestAnimationFrame(frame);
      /* belt and braces: never leave the cover up if rAF is throttled (background tab) */
      window.clearTimeout(r.timer);
      r.timer = window.setTimeout(() => { if (run.current.active) { if (!run.current.pushed) router.push(href); finish(); } }, T.maxWait + 800);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !(a instanceof HTMLAnchorElement)) return;
      if (run.current.active) { e.preventDefault(); return; } // one rift at a time
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download") || a.dataset.noRift !== undefined || a.closest("[data-no-rift]")) return;
      if (a.getAttribute("aria-haspopup")) return;
      const raw = a.getAttribute("href");
      if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:")) return;
      let url: URL;
      try { url = new URL(a.href, window.location.href); } catch { return; }
      if (url.origin !== window.location.origin) return;
      const to = url.pathname.replace(/\/$/, "") || "/";
      const from = path.current.replace(/\/$/, "") || "/";
      if (to === from) return; // same page (hash or query only)
      if (SKIP.test(to) || SKIP.test(from) || /\.[a-z0-9]{2,5}$/i.test(to)) return; // hidden rooms, files
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden) return;
      e.preventDefault();
      const cx = e.clientX || window.innerWidth / 2;
      const cy = e.clientY || window.innerHeight / 2;
      start(url.pathname + url.search + url.hash, to, nameFor(to, a), cx, cy);
    };

    /* capture phase: runs before next/link's own click handler, which then sees
       defaultPrevented and leaves the navigation to us */
    document.addEventListener("click", onClick, true);
    /* fetch the whoosh the first time a link is hovered or touched, so the first rift isn't silent */
    const onWarm = (e: Event) => {
      if (!(e.target as Element | null)?.closest?.("a[href^='/']")) return;
      warm("rift");
      document.removeEventListener("pointerover", onWarm, true);
      document.removeEventListener("touchstart", onWarm, true);
    };
    document.addEventListener("pointerover", onWarm, true);
    document.addEventListener("touchstart", onWarm, { capture: true, passive: true });
    const onPop = () => { if (run.current.active) finish(); };
    window.addEventListener("popstate", onPop);
    const r = run.current;
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onWarm, true);
      document.removeEventListener("touchstart", onWarm, true);
      window.removeEventListener("popstate", onPop);
      cancelAnimationFrame(r.raf);
      window.clearTimeout(r.timer);
    };
  }, [router]);

  return (
    <div ref={host} className="rift" data-state="idle" aria-hidden="true">
      <canvas ref={cv} className="rift-cv" />
      {/* decorative: Next's route announcer already tells screen readers about the new page */}
      <div ref={label} className="rift-label" />
    </div>
  );
}
