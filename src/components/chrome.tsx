"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AboutIcon, HomeIcon, LifeIcon, PenIcon, SoundOffIcon, SoundOnIcon, WorkIcon } from "./ui-icons";
import { play, setSound, soundOn, SOUND_EVENT } from "@/lib/sound";

/* Draw mode is only downloaded the first time someone turns it on. */
const DrawLayer = dynamic(() => import("./draw-layer").then((m) => m.DrawLayer), { ssr: false });

const DOCK = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/life", label: "Life", Icon: LifeIcon },
  { href: "/about", label: "About", Icon: AboutIcon },
  { href: "/experience", label: "Experience", Icon: WorkIcon },
] as const;

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

type VTDoc = Document & { startViewTransition?: (cb: () => Promise<void> | void) => { finished: Promise<void> } };

/* ---------------------------------------------------------------- theme */
function applyTheme(next: "light" | "dark") {
  const root = document.documentElement;
  root.classList.toggle("dark", next === "dark");
  root.style.colorScheme = next;
  try { localStorage.setItem("theme", next); } catch {}
}

function switchTheme(origin?: { x: number; y: number }) {
  const root = document.documentElement;
  const next = root.classList.contains("dark") ? "light" : "dark";
  const doc = document as VTDoc;
  if (reduced()) return applyTheme(next);
  if (doc.startViewTransition && origin) {
    root.style.setProperty("--bx", `${origin.x}px`);
    root.style.setProperty("--by", `${origin.y}px`);
    root.classList.add("theme-vt");
    const t = doc.startViewTransition(() => applyTheme(next));
    t.finished.finally(() => root.classList.remove("theme-vt"));
    return;
  }
  root.classList.add("theme-anim");
  applyTheme(next);
  window.setTimeout(() => root.classList.remove("theme-anim"), 550);
}

function Bulb() {
  const [pull, setPull] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<number | null>(null);
  const moved = useRef(false);
  const knob = useRef<HTMLButtonElement>(null);

  const fire = () => {
    play("bulb");
    const r = knob.current?.getBoundingClientRect();
    switchTheme(r ? { x: r.left + r.width / 2, y: 40 } : undefined);
  };
  const tug = () => {
    setPull(26);
    window.setTimeout(() => setPull(0), 160);
    fire();
  };

  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    start.current = e.clientY;
    moved.current = false;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent<HTMLButtonElement>) => {
    if (start.current === null) return;
    const d = Math.max(0, Math.min(60, e.clientY - start.current));
    if (d > 4) moved.current = true;
    setPull(d);
  };
  const up = () => {
    if (start.current === null) return;
    const wasPulled = pull > 18;
    start.current = null;
    setDragging(false);
    setPull(0);
    if (wasPulled) fire();
    else if (!moved.current) tug();
  };

  return (
    <div className="bulb">
      <span className="bulb-wire" />
      <svg className="bulb-svg" viewBox="0 0 34 50" aria-hidden="true">
        <defs>
          <radialGradient id="halo"><stop offset="0" stopColor="#ffd56b" stopOpacity=".55" /><stop offset="1" stopColor="#ffd56b" stopOpacity="0" /></radialGradient>
        </defs>
        <circle className="bulb-halo" cx="17" cy="30" r="26" fill="url(#halo)" />
        <rect className="bulb-cap" x="12" y="0" width="10" height="9" rx="1.5" />
        <path className="bulb-glass" d="M12 9h10v3c0 2 5 5 5 12a10 10 0 0 1-20 0c0-7 5-10 5-12z" />
        <path className="bulb-fil" d="M14.5 13v8l2.5 4 2.5-4v-8" />
      </svg>
      <button
        ref={knob}
        type="button"
        className={`bulb-cord${dragging ? " is-dragging" : ""}`}
        style={{ ["--pull" as string]: `${pull}px` }}
        aria-label="Pull the cord to switch between light and dark theme"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tug(); } }}
      >
        <span className="bulb-string" />
        <span className="bulb-knob" />
      </button>
    </div>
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
function Dock({ drawing, onDraw }: { drawing: boolean; onDraw: () => void }) {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);
  const frame = useRef(0);

  const magnify = (x: number | null) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      ref.current?.querySelectorAll<HTMLElement>(".dock-item").forEach((el) => {
        if (x === null) return el.style.setProperty("--m", "1");
        const r = el.getBoundingClientRect();
        const d = Math.abs(x - (r.left + r.width / 2));
        el.style.setProperty("--m", (1 + 0.42 * Math.max(0, 1 - d / 120)).toFixed(3));
      });
    });
  };

  return (
    <nav
      ref={ref}
      className="dock"
      aria-label="Main"
      onPointerMove={(e) => { if (e.pointerType === "mouse") magnify(e.clientX); }}
      onPointerLeave={() => magnify(null)}
    >
      {DOCK.map(({ href, label, Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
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
      <span className="dock-sep" aria-hidden="true" />
      <button
        type="button"
        className="dock-item"
        aria-label="Draw on this page"
        aria-pressed={drawing}
        onClick={onDraw}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") play("tick"); }}
      >
        <PenIcon />
        <span className="dock-tip" aria-hidden="true">Draw</span>
      </button>
    </nav>
  );
}

/* ---------------------------------------------------------------- transitions */
/**
 * Internal link clicks get a quick flowing-colour sweep: colours rise over the
 * page (240 ms), the route swaps underneath (inside a View Transition when the
 * browser has one, so old and new pages cross-blur), then the colours drift
 * off the top (300 ms). Nothing runs on first load, so LCP/CLS are untouched.
 */
function usePageSweep() {
  const router = useRouter();
  const pathname = usePathname();
  const sweep = useRef<HTMLDivElement>(null);
  const waiting = useRef<(() => void) | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (waiting.current) { waiting.current(); waiting.current = null; }
    const el = sweep.current;
    if (el && busy.current) {
      el.classList.remove("is-in");
      void el.offsetWidth;
      el.classList.add("is-out");
      window.setTimeout(() => { el.classList.remove("is-out"); busy.current = false; }, 330);
    }
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target || a.hasAttribute("download") || a.dataset.noSweep !== undefined) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      if (/^\/(admin|vault|api)/.test(url.pathname) || /\.(pdf|xml|txt|png|jpe?g|webp)$/.test(url.pathname)) return;
      if (reduced() || busy.current) return;
      e.preventDefault();
      e.stopPropagation();
      busy.current = true;
      const el = sweep.current;
      el?.classList.remove("is-out");
      el?.classList.add("is-in");
      const href = url.pathname + url.search + url.hash;
      const navigate = () => new Promise<void>((resolve) => {
        waiting.current = resolve;
        router.push(href);
        window.setTimeout(resolve, 1500);
      });
      window.setTimeout(() => {
        const doc = document as VTDoc;
        if (doc.startViewTransition) doc.startViewTransition(navigate);
        else void navigate();
      }, 240);
      /* safety: never leave the colours up */
      window.setTimeout(() => {
        if (busy.current && el?.classList.contains("is-in")) {
          el.classList.remove("is-in"); busy.current = false;
        }
      }, 2600);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return sweep;
}

/* ---------------------------------------------------------------- shell */
export function Chrome() {
  const pathname = usePathname();
  const sweep = usePageSweep();
  const [draw, setDraw] = useState(false);
  const [drawLoaded, setDrawLoaded] = useState(false);

  const toggleDraw = useCallback(() => {
    setDrawLoaded(true);
    setDraw((d) => !d);
    play("press");
  }, []);

  useEffect(() => { setDraw(false); }, [pathname]);

  return (
    <>
      <div ref={sweep} className="sweep" aria-hidden="true" style={{ viewTransitionName: "sweep" }} />
      <SoundToggle />
      <Bulb />
      <Dock drawing={draw} onDraw={toggleDraw} />
      {drawLoaded ? <DrawLayer active={draw} onExit={() => setDraw(false)} /> : null}
    </>
  );
}
