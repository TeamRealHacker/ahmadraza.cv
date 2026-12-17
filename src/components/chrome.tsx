"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode, type SVGProps } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AboutIcon, AtIcon, GridIcon, LifeIcon, MailIcon, MoonIcon, SunIcon, WorkIcon } from "./ui-icons";
import { onResumeLink, ResumePeek, ResumeViewer } from "./resume";
import { RESUME } from "@/lib/resume";
import { play } from "@/lib/sound";
import { whenEngaged } from "@/lib/when-engaged";
import { isDark, reduced, switchTheme, THEME_EVENT } from "@/lib/theme-switch";
export { THEME_EVENT } from "@/lib/theme-switch";
import { DockFace, type DockFaceHandle } from "./dock-face";
import type { PreviewKey } from "./dock-preview";

/* Draw mode is only downloaded the first time someone picks up the brush. */
/* Dock previews only render on hover, and the Rift only acts on a click: both
   ship as their own chunks so they stay off the first-load critical path. */
const DockPreviewCard = dynamic(() => import("./dock-preview").then((m) => m.DockPreviewCard), { ssr: false });
const Rift = dynamic(() => import("./rift").then((m) => m.Rift), { ssr: false });
const DrawLayer = dynamic(() => import("./draw-layer").then((m) => m.DrawLayer), { ssr: false });
/* The cursor halo and the right-click menu are flourishes: their own chunks, after hydration. */
const Cursor = dynamic(() => import("./cursor").then((m) => m.Cursor), { ssr: false });
const SiteMenu = dynamic(() => import("./site-menu").then((m) => m.SiteMenu), { ssr: false });
/* Winter snow: its own chunk, mounted only after load + idle so it never touches LCP. */
const Snow = dynamic(() => import("./snow").then((m) => m.Snow), { ssr: false });
/* Lamp, brush and sound toggle: wide screens with a mouse only, after load (desk-toys.tsx). */
const DeskToys = dynamic(() => import("./desk-toys").then((m) => m.DeskToys), { ssr: false });

/* ---------------------------------------------------------------- tab title */
/** When the visitor switches tabs, the tab says something; the real title comes back on return. */
const AWAY_TITLES = [
  "You left the web! ❄️ Come back",
  "It's snowing in here ❄️",
  "Your tab is getting cold ☃️",
  "Psst… the snow misses you ❄️",
  "Come back, the cocoa's still warm ☕",
];
const BACK_TITLES = ["Oh, you're back! ❄️", "Welcome back ☃️", "Missed you ❄️"];
function useAwayTitle() {
  useEffect(() => {
    let saved = "", away = "", n = Math.floor(Math.random() * AWAY_TITLES.length), backT = 0, marq = 0, marqT = 0;
    const stopMarq = () => { window.clearTimeout(marqT); window.clearInterval(marq); marq = 0; };
    const onVis = () => {
      if (document.hidden) {
        saved = document.title;
        away = AWAY_TITLES[n++ % AWAY_TITLES.length];
        document.title = away;
        /* after a few seconds away, the tab title starts scrolling like an old marquee */
        stopMarq();
        marqT = window.setTimeout(() => {
          const loop = away + "   ";
          let i = 0;
          marq = window.setInterval(() => {
            if (!document.hidden || document.title !== away) { stopMarq(); return; }
            i = (i + 1) % loop.length;
            away = (loop.slice(i) + loop.slice(0, i)).trimEnd() || loop;
            document.title = away;
          }, 650);
        }, 4000);
      } else if (saved) {
        stopMarq();
        const real = saved;
        saved = "";
        if (document.title !== away) return;
        /* a short hello on the way back, then the real title */
        document.title = BACK_TITLES[n % BACK_TITLES.length];
        window.clearTimeout(backT);
        backT = window.setTimeout(() => { if (!document.hidden) document.title = real; }, 1400);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearTimeout(backT);
      stopMarq();
      document.removeEventListener("visibilitychange", onVis);
      if (saved && document.title === away) document.title = saved;
    };
  }, []);
}


/* ---------------------------------------------------------------- dock */
type DockLink = { href: string; label: string; Icon?: (p: SVGProps<SVGSVGElement>) => ReactNode; mono?: boolean };
const NAV: DockLink[] = [
  { href: "/", label: "Home", mono: true },
  { href: "/work", label: "Work", Icon: GridIcon },
  { href: "/experience", label: "Experience", Icon: WorkIcon },
  { href: "/about", label: "About", Icon: AboutIcon },
  { href: "/life", label: "Life", Icon: LifeIcon },
  { href: "/contact", label: "Contact", Icon: MailIcon },
];

type PvHandlers = { onPv: (key: PreviewKey, el: HTMLElement, immediate?: boolean) => void; offPv: () => void };

function ThemeItem({ onPv, offPv }: PvHandlers) {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the theme class once after hydration
    setDark(isDark());
    const h = () => setDark(isDark());
    window.addEventListener(THEME_EVENT, h);
    return () => window.removeEventListener(THEME_EVENT, h);
  }, []);
  const label = dark ? "Light mode" : "Dark mode";
  return (
    <button
      type="button"
      className="dock-item dock-theme"
      aria-label={dark === null ? "Toggle dark mode" : `Switch to ${label.toLowerCase()}`}
      data-pv="theme"
      onClick={() => { play("bulb"); switchTheme(); }}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") { play("tick"); onPv("theme", e.currentTarget); } }}
      onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) onPv("theme", e.currentTarget, true); }}
      onBlur={offPv}
    >
      <span className="dock-ico"><SunIcon className="ico-sun" /><MoonIcon className="ico-moon" /></span>
      <span className="dock-tip" aria-hidden="true">{dark === null ? "Theme" : label}</span>
    </button>
  );
}

/**
 * macOS-style magnification, GPU only: one rAF spring eases each icon's scale
 * toward a cosine falloff around the pointer. Instead of growing margins (which
 * would reflow), neighbours are pushed apart with translateX and the glass
 * behind them stretches with scaleX, so layout never changes and there is no CLS.
 */
function Dock() {
  const pathname = usePathname();
  const router = useRouter();
  const ref = useRef<HTMLElement>(null);
  const glass = useRef<HTMLSpanElement>(null);
  const st = useRef({ x: null as number | null, s: [] as number[], v: [] as number[], raf: 0, c: null as number[] | null, w: 44, W: 0 });

  /* warm every dock route once the visitor engages (or ~4 s after load), not
     during the first load, where six route payloads competed with the hero */
  useEffect(() => whenEngaged(() => { NAV.forEach(({ href }) => router.prefetch(href)); router.prefetch("/socials"); }, 4000), [router]);
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);

  /* ---- hover previews: one glass card that glides between items (mouse / keyboard focus only) */
  const face = useRef<DockFaceHandle>(null);
  const pvRef = useRef<HTMLDivElement>(null);
  const [pvState, setPv] = useState<{ k: PreviewKey; path: string } | null>(null);
  /* a preview never survives a navigation */
  const pv = pvState && pvState.path === pathname ? pvState.k : null;
  const [dark, setDark] = useState(false);
  const pvTimer = useRef(0);
  const pvOpen = useRef(false);
  const placePv = useCallback((el: HTMLElement) => {
    const nav = ref.current;
    const card = pvRef.current;
    if (!nav || !card) return;
    const n = nav.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const half = (card.offsetWidth || 240) / 2;
    const center = r.left + r.width / 2;
    const clamped = Math.min(window.innerWidth - half - 10, Math.max(half + 10, center));
    card.style.setProperty("--pv-x", `${(clamped - n.left).toFixed(1)}px`);
    card.style.setProperty("--pv-arrow", `${(center - clamped).toFixed(1)}px`);
  }, []);
  const onPv = useCallback((key: PreviewKey, el: HTMLElement, immediate = false) => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches && !immediate) return;
    window.clearTimeout(pvTimer.current);
    const show = () => {
      setDark(isDark());
      setPv({ k: key, path: window.location.pathname });
      pvOpen.current = true;
      requestAnimationFrame(() => placePv(el));
    };
    if (pvOpen.current || immediate) show();
    else pvTimer.current = window.setTimeout(show, 260);
  }, [placePv]);
  const offPv = useCallback(() => {
    window.clearTimeout(pvTimer.current);
    pvTimer.current = window.setTimeout(() => { setPv(null); pvOpen.current = false; }, 90);
  }, []);
  useEffect(() => { pvOpen.current = false; }, [pathname]);
  useEffect(() => () => window.clearTimeout(pvTimer.current), []);

  /* ---- easter egg: tap the face five times quickly → /space */
  const taps = useRef<number[]>([]);
  const onFace = (e: React.MouseEvent) => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 1800), now];
    if (taps.current.length >= 5) {
      e.preventDefault();
      taps.current = [];
      play("press");
      router.push("/space");
    }
  };

  const step = useCallback(() => {
    const s = st.current;
    const nav = ref.current;
    /* the separator rides along with the icons (translate only) so nothing overlaps it */
    const items = nav?.querySelectorAll<HTMLElement>(":scope > .dock-item, :scope > .dock-sep");
    if (!nav || !items) { s.raf = 0; return; }
    /* read resting geometry once (before any writes) so the loop never thrashes layout */
    if (!s.c) {
      s.c = Array.from(items, (el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; });
      s.w = nav.querySelector<HTMLElement>(".dock-item")?.offsetWidth || 44;
      s.W = nav.offsetWidth;
      if (s.s.length !== items.length) { s.s = Array(items.length).fill(1); s.v = Array(items.length).fill(0); }
    }
    let moving = false;
    const extra: number[] = [];
    items.forEach((el, i) => {
      let target = 1;
      if (s.x !== null && !el.classList.contains("dock-sep")) {
        const d = Math.abs(s.x - (s.c?.[i] ?? 0));
        const k = Math.max(0, 1 - d / 120);
        target = 1 + 0.42 * (0.5 - 0.5 * Math.cos(k * Math.PI));
      }
      s.v[i] += (target - s.s[i]) * 0.26;
      s.v[i] *= 0.66;
      s.s[i] += s.v[i];
      if (Math.abs(target - s.s[i]) > 0.0008 || Math.abs(s.v[i]) > 0.0008) moving = true;
      extra[i] = (s.s[i] - 1) * s.w;
    });
    const total = extra.reduce((a, b) => a + b, 0);
    let acc = 0;
    items.forEach((el, i) => {
      const m = s.s[i];
      const dx = acc + extra[i] / 2 - total / 2;
      acc += extra[i];
      el.style.transform = el.classList.contains("dock-sep")
        ? `translate3d(${dx.toFixed(2)}px, 0, 0)`
        : `translate3d(${dx.toFixed(2)}px, ${((1 - m) * 10).toFixed(2)}px, 0) scale(${m.toFixed(4)})`;
    });
    if (glass.current) glass.current.style.transform = `scaleX(${((s.W + total) / (s.W || 1)).toFixed(4)})`;
    s.raf = moving ? requestAnimationFrame(step) : 0;
    if (!moving && s.x === null) s.c = null;
  }, []);

  const aim = (x: number | null) => {
    if (x !== null && reduced()) return;
    st.current.x = x;
    if (!st.current.raf) st.current.raf = requestAnimationFrame(step);
  };

  /* fetch the preview chunk as the pointer reaches the dock, before the first card is needed */
  const warmPv = () => { void import("./dock-preview"); };

  const tick = (e: RPointerEvent) => { if (e.pointerType === "mouse") play("tick"); };

  return (
    <nav
      ref={ref}
      className="dock"
      aria-label="Main"
      data-pv-open={pv ? "" : undefined}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        aim(e.clientX);
        const f = ref.current?.querySelector<HTMLElement>(".dock-face");
        if (f) { const r = f.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2); face.current?.look(Math.abs(dx) < 18 ? "c" : dx < 0 ? "l" : "r"); }
      }}
      onPointerEnter={warmPv}
      onFocus={warmPv}
      onPointerLeave={() => { aim(null); offPv(); face.current?.look("c"); }}
    >
      <span ref={glass} className="dock-glass" aria-hidden="true" />
      <div ref={pvRef} className="dock-pv" data-on={pv ? "1" : "0"} aria-hidden="true">
        <div className="dock-pv-card">{pv ? <DockPreviewCard k={pv} dark={dark} /> : null}</div>
      </div>
      {NAV.map(({ href, label, Icon, mono }) => {
        const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            prefetch={false}
            className={`dock-item${mono ? " dock-home" : ""}`}
            aria-label={mono ? "Ahmad Raza, home" : label}
            aria-current={active ? "page" : undefined}
            onPointerEnter={(e) => { tick(e); if (e.pointerType === "mouse") { onPv(href as PreviewKey, e.currentTarget); if (mono) face.current?.happy(true); } }}
            onPointerLeave={() => { if (mono) face.current?.happy(false); }}
            onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) onPv(href as PreviewKey, e.currentTarget, true); }}
            onBlur={offPv}
            onClick={mono ? onFace : offPv}
          >
            {mono ? <DockFace ref={face} /> : Icon ? <Icon /> : null}
            <span className="dock-tip" aria-hidden="true">{label}</span>
          </Link>
        );
      })}
      <span className="dock-sep" aria-hidden="true" />
      <a
        href="/resume"
        className="dock-item dock-cv"
        aria-label="Résumé"
        aria-haspopup="dialog"
        aria-controls="resume-viewer"
        aria-current={pathname === "/resume" ? "page" : undefined}
        onClick={(e) => { offPv(); onResumeLink(e); }}
        onPointerEnter={(e) => { tick(e); if (e.pointerType === "mouse") onPv("/resume", e.currentTarget); }}
        onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) onPv("/resume", e.currentTarget, true); }}
        onBlur={offPv}
      >
        <span className="dock-cv-sheet" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={RESUME.thumb} alt="" aria-hidden="true" width={150} height={212} decoding="async" />
        </span>
        <span className="dock-tip" aria-hidden="true">Résumé</span>
      </a>
      <Link
        href="/socials"
        prefetch={false}
        className="dock-item"
        aria-label="Socials"
        aria-current={pathname === "/socials" ? "page" : undefined}
        onPointerEnter={(e) => { tick(e); if (e.pointerType === "mouse") onPv("/socials", e.currentTarget); }}
        onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) onPv("/socials", e.currentTarget, true); }}
        onBlur={offPv}
        onClick={offPv}
      >
        <AtIcon />
        <span className="dock-tip" aria-hidden="true">Socials</span>
      </Link>
      <ThemeItem onPv={onPv} offPv={offPv} />
    </nav>
  );
}

/* ---------------------------------------------------------------- eggs */
/** The Easter eggs are their own chunk, fetched when the page is idle (or at the first theme switch). */
function useEggs() {
  useEffect(() => {
    let ready = false, idle = 0;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (n: number) => void };
    const load = (pending?: string) => import("./eggs").then((m) => { ready = true; m.init(pending); });
    const onTheme = (e: Event) => { if (!ready) void load(String((e as CustomEvent).detail)); };
    window.addEventListener(THEME_EVENT, onTheme);
    const go = () => { idle = w.requestIdleCallback ? w.requestIdleCallback(() => void load(), { timeout: 4000 }) : window.setTimeout(() => void load(), 2500); };
    if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
    return () => {
      window.removeEventListener(THEME_EVENT, onTheme);
      window.removeEventListener("load", go);
      if (w.cancelIdleCallback) w.cancelIdleCallback(idle); else window.clearTimeout(idle);
    };
  }, []);
}

/**
 * The dock tucks away while reading down the page and comes back on any
 * scroll up, near the top, or when the pointer reaches the bottom edge.
 * One passive scroll listener, at most one attribute write per frame, and
 * scrollY is the only thing read (no layout). The motion itself is a CSS
 * transform on the dock (and its snow drift layer), so it runs on the compositor.
 */
function useDockHide(pathname: string) {
  useEffect(() => {
    /* the flag goes on the dock and its drift layer only: a class or attribute
       on <html> would restyle the root and repaint the whole sky behind the page */
    const w = window as Window & { __dockT?: number; __dockHidden?: boolean };
    let last = window.scrollY, hidden = false, queued = false, acc = 0;
    const mark = (h: boolean) => document.querySelectorAll(".dock, .snow-piles.is-fixed").forEach((n) => n.toggleAttribute("data-hide", h));
    const set = (h: boolean) => {
      if (h === hidden) return;
      hidden = h;
      w.__dockT = performance.now();
      w.__dockHidden = h;
      mark(h);
    };
    const onFrame = () => {
      queued = false;
      const y = window.scrollY;
      const d = y - last;
      last = y;
      if (y < 140) { acc = 0; set(false); return; }
      /* a little hysteresis so trackpad jitter never flickers it */
      acc = Math.sign(d) === Math.sign(acc) ? acc + d : d;
      if (acc > 24) set(true);
      else if (acc < -10) set(false);
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(onFrame); } };
    const onMove = (e: PointerEvent) => { if (hidden && e.pointerType === "mouse" && e.clientY > window.innerHeight - 70) set(false); };
    const onFocus = (e: FocusEvent) => { if (hidden && (e.target as Element | null)?.closest?.(".dock")) set(false); };
    set(false);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("focusin", onFocus);
      w.__dockHidden = false;
      mark(false);
    };
  }, [pathname]);
}

/* ---------------------------------------------------------------- shell */
const REVEAL = "main .sec-head, main .row, main [data-reveal], main .showcase > :not(.cards):not(.sec-head), main .sec > :not(.rows):not(.sec-head):not(.showcase), main .col > .reviews, main .page-head";

export function Chrome() {
  const pathname = usePathname();
  const [draw, setDraw] = useState(false);
  const [drawLoaded, setDrawLoaded] = useState(false);

  const toggleDraw = useCallback(() => {
    setDrawLoaded(true);
    setDraw((d) => !d);
    play("press");
  }, []);

  useEffect(() => { setDraw(false); }, [pathname]);
  useAwayTitle();
  useEggs();
  useDockHide(pathname);
  const [snow, setSnow] = useState(false);
  const [toys, setToys] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)");
    let armed = false;
    const sync = () => { if (armed) setToys(mq.matches); };
    const go = () => { armed = true; sync(); };
    if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
    mq.addEventListener("change", sync);
    return () => { window.removeEventListener("load", go); mq.removeEventListener("change", sync); };
  }, []);
  useEffect(() => {
    if (reduced()) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    let t = 0;
    const go = () => { t = window.setTimeout(() => { if (w.requestIdleCallback) w.requestIdleCallback(() => setSnow(true), { timeout: 2500 }); else setSnow(true); }, 700); };
    if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
    return () => { clearTimeout(t); window.removeEventListener("load", go); };
  }, []);
  /* scroll reveal: tag sections/rows, stagger siblings, fade+rise once in view (transform/opacity only) */
  useEffect(() => {
    if (reduced() || !("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    let io: IntersectionObserver | null = null;
    const id = requestAnimationFrame(() => {
      /* Anything already on screen at first paint stays as it is: hiding and
         re-showing above-the-fold text pushed LCP back to after hydration. */
      const vh = window.innerHeight;
      const els = Array.from(document.querySelectorAll<HTMLElement>(REVEAL)).filter((el) => {
        if (el.dataset.rv) return false;
        const r = el.getBoundingClientRect();
        return r.top >= vh * 0.92 || r.bottom <= 0;
      });
      const count = new Map<Element | null, number>();
      io = new IntersectionObserver((entries) => {
        for (const e of entries) if (e.isIntersecting) { (e.target as HTMLElement).dataset.in = ""; io?.unobserve(e.target); }
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
      for (const el of els) {
        const n = count.get(el.parentElement) ?? 0;
        count.set(el.parentElement, n + 1);
        el.dataset.rv = "";
        el.style.setProperty("--rd", `${Math.min(n, 7) * 55}ms`);
        io.observe(el);
      }
      root.classList.add("rv");
    });
    return () => { cancelAnimationFrame(id); io?.disconnect(); };
  }, [pathname]);
  useEffect(() => { document.documentElement.toggleAttribute("data-drawing", draw); }, [draw]);
  /* easter egg: type the word "space" anywhere (outside a text field) → /space */
  const router = useRouter();
  useEffect(() => {
    let buf = "";
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      buf = (buf + e.key.toLowerCase()).slice(-5);
      if (buf === "space" && window.location.pathname !== "/space") {
        buf = "";
        play("press");
        router.push("/space");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
  /* preload the draw chunk when idle so picking up the brush is instant */
  useEffect(() => {
    if (reduced()) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    const go = () => { void import("./draw-layer"); };
    if (w.requestIdleCallback) w.requestIdleCallback(go); else window.setTimeout(go, 2000);
  }, []);

  return (
    <>
      {toys ? <DeskToys held={draw} onPick={toggleDraw} /> : null}
      <Dock />
      <ResumePeek />
      <ResumeViewer />
      <Cursor />
      <SiteMenu />
      <Rift />
      {snow ? <Snow pathname={pathname} /> : null}
      {drawLoaded ? <DrawLayer active={draw} onExit={() => setDraw(false)} /> : null}
    </>
  );
}
