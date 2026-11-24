"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AboutIcon, HomeIcon, LifeIcon, MailIcon, SoundOffIcon, SoundOnIcon, WorkIcon } from "./ui-icons";
import { play, setSound, soundOn, SOUND_EVENT } from "@/lib/sound";

/* Draw mode is only downloaded the first time someone picks up the brush. */
const DrawLayer = dynamic(() => import("./draw-layer").then((m) => m.DrawLayer), { ssr: false });

const DOCK = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/life", label: "Life", Icon: LifeIcon },
  { href: "/about", label: "About", Icon: AboutIcon },
  { href: "/experience", label: "Experience", Icon: WorkIcon },
  { href: "/contact", label: "Contact", Icon: MailIcon },
] as const;

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDark = () => document.documentElement.classList.contains("dark");

/* ---------------------------------------------------------------- theme */
/**
 * Instant theme switch: flip one class on <html>; every colour is a CSS
 * variable, so React re-renders nothing. Transitions are frozen for exactly
 * one frame so nothing on the page cross-fades (that was the lag).
 */
export const THEME_EVENT = "ar:theme";
function switchTheme() {
  const root = document.documentElement;
  const next = isDark() ? "light" : "dark";
  root.classList.add("no-tx");
  root.classList.toggle("dark", next === "dark");
  root.style.colorScheme = next;
  try { localStorage.setItem("theme", next); } catch {}
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.classList.remove("no-tx");
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: next }));
  }));
}

/* ---------------------------------------------------------------- bulb */
/**
 * Hanging glass bulb with a pull chain. Physics runs in one rAF loop that
 * writes transforms straight to the DOM (no React state per frame): the chain
 * is a damped spring, the bulb a damped pendulum that gets a kick on release.
 */
function Bulb() {
  const host = useRef<HTMLDivElement>(null);
  const lamp = useRef<HTMLDivElement>(null);
  const chain = useRef<HTMLButtonElement>(null);
  const sim = useRef({ y: 0, vy: 0, a: 0, va: 0, drag: false, startY: 0, startX: 0, moved: false, raf: 0, held: 0 });

  const setLit = (lit: boolean) => host.current?.setAttribute("data-lit", lit ? "1" : "0");

  useEffect(() => {
    setLit(!isDark());
    const h = () => setLit(!isDark());
    window.addEventListener(THEME_EVENT, h);
    return () => window.removeEventListener(THEME_EVENT, h);
  }, []);

  const loop = useCallback(() => {
    const s = sim.current;
    if (!s.drag) {
      s.vy += -s.y * 0.22; s.vy *= 0.72; s.y += s.vy;
    }
    s.va += -s.a * 0.035; s.va *= 0.94; s.a += s.va;
    if (chain.current) chain.current.style.setProperty("--pull", `${s.y.toFixed(2)}px`);
    if (lamp.current) lamp.current.style.transform = `rotate(${s.a.toFixed(3)}deg)`;
    const settled = !s.drag && Math.abs(s.y) < 0.05 && Math.abs(s.vy) < 0.05 && Math.abs(s.a) < 0.02 && Math.abs(s.va) < 0.02;
    if (settled) { s.raf = 0; return; }
    s.raf = requestAnimationFrame(loop);
  }, []);
  const kick = useCallback(() => { if (!sim.current.raf) sim.current.raf = requestAnimationFrame(loop); }, [loop]);
  useEffect(() => () => cancelAnimationFrame(sim.current.raf), []);

  const fire = () => {
    play("bulb");
    const s = sim.current;
    s.va += (Math.random() > 0.5 ? 1 : -1) * 1.6;
    switchTheme();
    kick();
  };

  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    const s = sim.current;
    s.drag = true; s.moved = false; s.startY = e.clientY - s.y; s.startX = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
    kick();
  };
  const move = (e: RPointerEvent<HTMLButtonElement>) => {
    const s = sim.current;
    if (!s.drag) return;
    const raw = Math.max(0, e.clientY - s.startY);
    s.y = raw < 50 ? raw : 50 + (raw - 50) * 0.25; /* rubber band past 50px */
    s.a += ((e.clientX - s.startX) * 0.04 - s.a) * 0.08;
    if (raw > 4) s.moved = true;
  };
  const up = () => {
    const s = sim.current;
    if (!s.drag) return;
    s.drag = false;
    if (s.y > 22) fire();
    else if (!s.moved) { s.vy = 9; fire(); }
    kick();
  };

  return (
    <div ref={host} className="bulb" data-lit="1">
      <div className="bulb-cast" aria-hidden="true" />
      <div ref={lamp} className="bulb-lamp">
        <span className="bulb-wire" aria-hidden="true" />
        <svg className="bulb-svg" viewBox="0 0 60 96" aria-hidden="true">
          <defs>
            <linearGradient id="bSock" x1="0" x2="1">
              <stop offset="0" stopColor="#5d5d61" /><stop offset=".35" stopColor="#d9d9dc" />
              <stop offset=".55" stopColor="#f5f5f6" /><stop offset="1" stopColor="#6a6a6e" />
            </linearGradient>
            <linearGradient id="bCap" x1="0" x2="1">
              <stop offset="0" stopColor="#1d1d1f" /><stop offset=".5" stopColor="#4a4a4e" /><stop offset="1" stopColor="#161618" />
            </linearGradient>
            <radialGradient id="bGlassOff" cx=".38" cy=".42" r=".7">
              <stop offset="0" stopColor="#ffffff" stopOpacity=".2" />
              <stop offset=".7" stopColor="#c8ccd4" stopOpacity=".1" />
              <stop offset="1" stopColor="#8a8f99" stopOpacity=".28" />
            </radialGradient>
            <radialGradient id="bGlassOn" cx=".5" cy=".58" r=".62">
              <stop offset="0" stopColor="#fffbe8" />
              <stop offset=".35" stopColor="#ffe7a3" />
              <stop offset=".8" stopColor="#ffc861" stopOpacity=".92" />
              <stop offset="1" stopColor="#f6a93b" stopOpacity=".85" />
            </radialGradient>
            <filter id="bBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4" /></filter>
          </defs>
          {/* cap + threaded socket */}
          <rect x="22" y="0" width="16" height="10" rx="2" fill="url(#bCap)" />
          <rect x="20" y="9" width="20" height="17" rx="2.5" fill="url(#bSock)" />
          <path d="M20.5 13.5h19M20.5 17.5h19M20.5 21.5h19" stroke="#000" strokeOpacity=".22" strokeWidth=".9" />
          {/* glass */}
          <path className="bulb-glass-off" d="M22 26h16c0 5 12 12 12 30a20 20 0 0 1-40 0c0-18 12-25 12-30z" fill="url(#bGlassOff)" />
          <path className="bulb-glass-on" d="M22 26h16c0 5 12 12 12 30a20 20 0 0 1-40 0c0-18 12-25 12-30z" fill="url(#bGlassOn)" />
          <path d="M22 26h16c0 5 12 12 12 30a20 20 0 0 1-40 0c0-18 12-25 12-30z" fill="none" className="bulb-rim" strokeWidth=".8" />
          {/* stem + filament */}
          <path d="M27 27v20M33 27v20" className="bulb-stem" strokeWidth=".8" fill="none" />
          <path className="bulb-fil-glow" d="M27 47q1.5-4 3 0t3 0" fill="none" strokeWidth="3.2" filter="url(#bBlur)" />
          <path className="bulb-fil" d="M27 47q.75-3 1.5 0t1.5 0t1.5 0t1.5 0" fill="none" strokeWidth="1" strokeLinecap="round" />
          {/* specular highlights */}
          <path d="M17 47c1-7 5-11 8-14" stroke="#fff" strokeOpacity=".55" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <ellipse cx="18.5" cy="58" rx="1.4" ry="3" fill="#fff" fillOpacity=".35" />
        </svg>
      </div>
      <button
        ref={chain}
        type="button"
        className="bulb-chain"
        aria-label="Pull the chain to switch light and dark theme"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sim.current.vy = 9; fire(); } }}
      >
        <span className="bulb-string" />
        <span className="bulb-bead" />
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- brush */
function Brush({ held, onPick }: { held: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      className={`brush${held ? " is-held" : ""}`}
      aria-label={held ? "Put the brush down" : "Pick up the brush and draw on this page"}
      aria-pressed={held}
      title="Pick up the brush to draw"
      onClick={onPick}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") play("tick"); }}
    >
      <svg viewBox="0 0 40 220" aria-hidden="true">
        <defs>
          <linearGradient id="brWood" x1="0" x2="1">
            <stop offset="0" stopColor="#7a4a22" /><stop offset=".3" stopColor="#c98a4b" />
            <stop offset=".55" stopColor="#e0a462" /><stop offset="1" stopColor="#6b3e1a" />
          </linearGradient>
          <linearGradient id="brMetal" x1="0" x2="1">
            <stop offset="0" stopColor="#6f7178" /><stop offset=".35" stopColor="#e9eaee" />
            <stop offset=".6" stopColor="#fbfbfc" /><stop offset="1" stopColor="#5d5f66" />
          </linearGradient>
          <linearGradient id="brHair" x1="0" x2="1">
            <stop offset="0" stopColor="#2a1d14" /><stop offset=".45" stopColor="#5b4330" /><stop offset="1" stopColor="#1f150e" />
          </linearGradient>
          <linearGradient id="brPaint" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--brush-paint)", stopOpacity: 0 }} />
            <stop offset=".45" style={{ stopColor: "var(--brush-paint)" }} />
          </linearGradient>
        </defs>
        {/* handle: long tapered lacquered wood */}
        <path d="M14 0h12c1.5 0 2 1 2 3l-1 120H13L12 3c0-2 .5-3 2-3z" fill="url(#brWood)" />
        <path d="M17 6l-.6 110" stroke="#fff" strokeOpacity=".28" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M22.5 10c.4 30-.6 60 .2 100" stroke="#4a2a10" strokeOpacity=".25" strokeWidth=".6" fill="none" />
        {/* ferrule */}
        <path d="M13 122h14l1.5 34h-17z" fill="url(#brMetal)" />
        <path d="M12.8 128h14.4M12.6 133h14.8" stroke="#000" strokeOpacity=".22" strokeWidth=".8" />
        {/* bristles */}
        <path d="M11.5 155h17c1 14-1 30-5.5 44-1.3 4-3.4 7-3 9-1-3-2-5-3.6-9-4.5-14-6-30-4.9-44z" fill="url(#brHair)" />
        <path d="M13 178c1.5 12 4 22 7 30 2-8 5.5-18 7.2-30-4 2-10 2-14.2 0z" fill="url(#brPaint)" className="brush-paint" />
        <path d="M16 160c0 12 1.5 26 4 40" stroke="#fff" strokeOpacity=".12" strokeWidth="1" fill="none" />
      </svg>
      <span className="brush-tip-label" aria-hidden="true">Draw</span>
    </button>
  );
}

/* ---------------------------------------------------------------- sound */
function SoundToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    setOn(soundOn());
    const h = (e: Event) => setOn(Boolean((e as CustomEvent).detail));
    window.addEventListener(SOUND_EVENT, h);
    return () => window.removeEventListener(SOUND_EVENT, h);
  }, []);
  return (
    <button
      type="button"
      className="sound-toggle"
      aria-pressed={!on}
      aria-label={on ? "Mute sound effects" : "Turn sound effects on"}
      title={on ? "Mute sounds" : "Sounds off"}
      onClick={() => { setSound(!on); setOn(!on); if (!on) window.setTimeout(() => play("tick"), 0); }}
    >
      {on ? <SoundOnIcon /> : <SoundOffIcon />}
    </button>
  );
}

/* ---------------------------------------------------------------- dock */
/**
 * Spring magnification: one rAF loop eases each icon's scale toward its
 * target with a damped spring and writes transform only. Settles and stops.
 */
function Dock() {
  const pathname = usePathname();
  const router = useRouter();
  const ref = useRef<HTMLElement>(null);
  const st = useRef({ x: null as number | null, s: [1, 1, 1, 1], v: [0, 0, 0, 0], raf: 0, c: null as number[] | null });

  useEffect(() => { DOCK.forEach(({ href }) => router.prefetch(href)); }, [router]);
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);

  const step = useCallback(() => {
    const s = st.current;
    const items = ref.current?.querySelectorAll<HTMLElement>(".dock-item");
    if (!items) { s.raf = 0; return; }
    /* read resting centres once (before any writes) so the loop never thrashes layout */
    if (!s.c) s.c = Array.from(items, (el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; });
    let moving = false;
    items.forEach((el, i) => {
      let target = 1;
      if (s.x !== null) {
        const d = Math.abs(s.x - (s.c?.[i] ?? 0));
        const k = Math.max(0, 1 - d / 110);
        target = 1 + 0.34 * (Math.cos((1 - k) * Math.PI) * -0.5 + 0.5) * (k > 0 ? 1 : 0);
      }
      s.v[i] += (target - s.s[i]) * 0.24;
      s.v[i] *= 0.68;
      s.s[i] += s.v[i];
      if (Math.abs(target - s.s[i]) > 0.0008 || Math.abs(s.v[i]) > 0.0008) moving = true;
      const m = s.s[i];
      el.style.transform = `translate3d(0, ${((1 - m) * 15).toFixed(2)}px, 0) scale(${m.toFixed(4)})`;
      el.style.marginInline = `${((m - 1) * 11).toFixed(2)}px`;
    });
    s.raf = moving ? requestAnimationFrame(step) : 0;
    if (!moving && s.x === null) s.c = null;
  }, []);

  const aim = (x: number | null) => {
    st.current.x = x;
    if (!st.current.raf) st.current.raf = requestAnimationFrame(step);
  };

  return (
    <nav
      ref={ref}
      className="dock"
      aria-label="Main"
      onPointerMove={(e) => { if (e.pointerType === "mouse") aim(e.clientX); }}
      onPointerLeave={() => aim(null)}
    >
      {DOCK.map(({ href, label, Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            prefetch
            className="dock-item"
            aria-label={label}
            aria-current={active ? "page" : undefined}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") play("tick"); }}
          >
            <Icon />
            <span className="dock-tip" aria-hidden="true">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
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
  /* scroll reveal: tag sections/rows, stagger siblings, fade+rise once in view (transform/opacity only) */
  useEffect(() => {
    if (reduced() || !("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    let io: IntersectionObserver | null = null;
    const id = requestAnimationFrame(() => {
      const els = Array.from(document.querySelectorAll<HTMLElement>(REVEAL)).filter((el) => !el.dataset.rv);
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
  /* warm the draw chunk when idle so picking up the brush is instant */
  useEffect(() => {
    if (reduced()) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    const go = () => { void import("./draw-layer"); };
    if (w.requestIdleCallback) w.requestIdleCallback(go); else window.setTimeout(go, 2000);
  }, []);

  return (
    <>
      <SoundToggle />
      <Bulb />
      <Brush held={draw} onPick={toggleDraw} />
      <Dock />
      {drawLoaded ? <DrawLayer active={draw} onExit={() => setDraw(false)} /> : null}
    </>
  );
}
