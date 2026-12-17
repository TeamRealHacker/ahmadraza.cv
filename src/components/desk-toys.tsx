"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { SoundOffIcon, SoundOnIcon } from "./ui-icons";
import { play, setSound, soundOn, SOUND_EVENT } from "@/lib/sound";
import { isDark, switchTheme, THEME_EVENT } from "@/lib/theme-switch";
import "./desk-toys.css";

/*
 * Desk toys: the hanging lamp (pull it to switch theme), the paint brush (draw
 * mode) and the sound toggle. Flourishes, not navigation (the dock has the
 * theme switch), so they live in their own chunk, mount only after the page
 * has loaded, and only on wide screens with a mouse: on phones and tablets they
 * crowded the hero. They fade in, sit quiet until hovered, and never shift
 * layout (all fixed-position).
 */
/* ---------------------------------------------------------------- bulb */
/**
 * Hanging glass bulb with a pull cord that hangs from the socket's side
 * eyelet, the way a real pull-chain socket works. The cord lives inside the
 * lamp, so it swings with the bulb, and has its own pendulum on top of that.
 * Physics runs in one rAF loop that writes CSS vars / transforms straight to
 * the DOM (no React state per frame) and stops once everything settles.
 */
function Bulb() {
  const host = useRef<HTMLDivElement>(null);
  const lamp = useRef<HTMLDivElement>(null);
  const chain = useRef<HTMLButtonElement>(null);
  const sim = useRef({ y: 0, vy: 0, a: 0, va: 0, c: 0, vc: 0, drag: false, startY: 0, startX: 0, travel: 0, raf: 0 });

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
      s.vy += -s.y * 0.2; s.vy *= 0.7; s.y += s.vy;          /* cord springs back up */
      s.vc += -s.c * 0.06; s.vc *= 0.9; s.c += s.vc;         /* cord swings under the bulb */
    }
    s.va += -s.a * 0.03; s.va *= 0.95; s.a += s.va;          /* bulb sways on its wire */
    const el = chain.current;
    if (el) {
      el.style.setProperty("--pull", `${s.y.toFixed(2)}px`);
      el.style.setProperty("--swing", `${s.c.toFixed(3)}deg`);
    }
    if (lamp.current) lamp.current.style.transform = `rotate(${s.a.toFixed(3)}deg)`;
    const settled = !s.drag && Math.abs(s.y) < 0.05 && Math.abs(s.vy) < 0.05 && Math.abs(s.a) < 0.02 && Math.abs(s.va) < 0.02 && Math.abs(s.c) < 0.03 && Math.abs(s.vc) < 0.03;
    if (settled) {
      s.raf = 0; s.y = s.a = s.c = 0;
      if (el) { el.style.setProperty("--pull", "0px"); el.style.setProperty("--swing", "0deg"); }
      if (lamp.current) lamp.current.style.transform = "";
      return;
    }
    s.raf = requestAnimationFrame(loop);
  }, []);
  const kick = useCallback(() => { if (!sim.current.raf) sim.current.raf = requestAnimationFrame(loop); }, [loop]);
  useEffect(() => () => cancelAnimationFrame(sim.current.raf), []);

  const fire = (dir = 0) => {
    play("bulb");
    const s = sim.current;
    const d = dir || (Math.random() > 0.5 ? 1 : -1);
    s.va += d * 1.4;      /* the tug rocks the bulb */
    s.vc += -d * 3.2;     /* and the cord swings the other way */
    switchTheme();
    kick();
  };

  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    const s = sim.current;
    s.drag = true; s.travel = 0; s.startY = e.clientY - s.y; s.startX = e.clientX;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    kick();
  };
  const move = (e: RPointerEvent<HTMLButtonElement>) => {
    const s = sim.current;
    if (!s.drag) return;
    const raw = Math.max(0, e.clientY - s.startY);
    const dx = e.clientX - s.startX;
    s.y = raw < 44 ? raw : 44 + (raw - 44) * 0.22;           /* rubber band past 44px */
    s.c = Math.max(-28, Math.min(28, (-Math.atan2(dx, 60 + s.y) * 180) / Math.PI));
    s.a += (dx * 0.025 - s.a) * 0.08;
    s.travel = Math.max(s.travel, Math.hypot(dx, raw));
  };
  const up = () => {
    const s = sim.current;
    if (!s.drag) return;
    s.drag = false;
    if (s.y > 20) fire(s.c > 0 ? -1 : 1);
    else if (s.travel < 10) { s.vy = 8; fire(); }   /* plain click / tap */
    kick();
  };

  return (
    <div ref={host} className="bulb" data-lit="1">
      <div className="bulb-cast" aria-hidden="true" />
      <div ref={lamp} className="bulb-lamp">
        <span className="bulb-wire" aria-hidden="true" />
        <svg className="bulb-svg" viewBox="0 0 60 100" aria-hidden="true">
          <defs>
            <linearGradient id="bSock" x1="0" x2="1">
              <stop offset="0" stopColor="#141416" /><stop offset=".32" stopColor="#3b3b40" />
              <stop offset=".5" stopColor="#5a5a60" /><stop offset=".72" stopColor="#2a2a2e" /><stop offset="1" stopColor="#0f0f11" />
            </linearGradient>
            <linearGradient id="bBand" x1="0" x2="1">
              <stop offset="0" stopColor="#55585f" /><stop offset=".4" stopColor="#c9ccd3" />
              <stop offset=".6" stopColor="#f2f3f6" /><stop offset="1" stopColor="#4c4f56" />
            </linearGradient>
            <linearGradient id="bThread" x1="0" x2="1">
              <stop offset="0" stopColor="#77787d" /><stop offset=".38" stopColor="#e6e7ea" />
              <stop offset=".55" stopColor="#ffffff" /><stop offset="1" stopColor="#6c6d72" />
            </linearGradient>
            <radialGradient id="bGlassOff" cx=".4" cy=".45" r=".72">
              <stop offset="0" stopColor="#ffffff" stopOpacity=".16" />
              <stop offset=".65" stopColor="#d9dce2" stopOpacity=".08" />
              <stop offset="1" stopColor="#9aa0aa" stopOpacity=".3" />
            </radialGradient>
            <radialGradient id="bGlassOn" cx=".5" cy=".55" r=".62">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset=".3" stopColor="#f6f8ff" />
              <stop offset=".72" stopColor="#e3e9fb" stopOpacity=".92" />
              <stop offset="1" stopColor="#c9d2ee" stopOpacity=".88" />
            </radialGradient>
            <filter id="bBlur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="1.6" /></filter>
          </defs>
          {/* cord grip + matte black socket with a steel band */}
          <rect x="25" y="0" width="10" height="7" rx="1.5" fill="#1b1b1e" />
          <path d="M19 8.5c0-1.4 1.1-2.5 2.5-2.5h17c1.4 0 2.5 1.1 2.5 2.5V25H19z" fill="url(#bSock)" />
          <path d="M20.5 9.5h19" stroke="#fff" strokeOpacity=".08" strokeWidth=".8" />
          <rect x="18.5" y="23" width="23" height="3.2" rx="1.2" fill="url(#bBand)" />
          {/* side eyelet the pull cord hangs from */}
          <circle cx="43.2" cy="21" r="2" fill="none" stroke="url(#bBand)" strokeWidth="1.3" />
          <path d="M41 19.6h1.2" stroke="#55585f" strokeWidth="1.3" strokeLinecap="round" />
          {/* threaded base */}
          <rect x="22" y="26" width="16" height="9" rx="1.5" fill="url(#bThread)" />
          <path d="M22.2 28.6l15.6-1.2M22.2 31.4l15.6-1.2M22.2 34.2l15.6-1.2" stroke="#000" strokeOpacity=".2" strokeWidth=".8" />
          {/* glass */}
          <path className="bulb-glass-off" d="M23 35c0 6-13 10.5-13 27a20 20 0 0 0 40 0c0-16.5-13-21-13-27z" fill="url(#bGlassOff)" />
          <path className="bulb-glass-on" d="M23 35c0 6-13 10.5-13 27a20 20 0 0 0 40 0c0-16.5-13-21-13-27z" fill="url(#bGlassOn)" />
          <path className="bulb-rim" d="M23 35c0 6-13 10.5-13 27a20 20 0 0 0 40 0c0-16.5-13-21-13-27z" fill="none" strokeWidth=".7" />
          {/* glass stem + lead wires + coiled filament */}
          <path className="bulb-stem" d="M27.5 35.5l1.2 8h2.6l1.2-8" fill="none" strokeWidth=".7" />
          <path className="bulb-stem" d="M28.6 43.5L26 58M31.4 43.5L34 58" fill="none" strokeWidth=".6" />
          <path className="bulb-fil-glow" d="M26 58c1-3 2-3 2.7 0s1.6 3 2.6 0 1.7-3 2.7 0" fill="none" strokeWidth="4" strokeLinecap="round" filter="url(#bBlur)" />
          <path className="bulb-fil" d="M26 58c.5-1.6 1-1.6 1.35 0s.85 1.6 1.35 0 .85-1.6 1.3 0 .85 1.6 1.3 0 .85-1.6 1.35 0 .85 1.6 1.35 0" fill="none" strokeWidth=".9" strokeLinecap="round" />
          {/* specular highlights */}
          <path d="M15.5 56c.6-6.5 4.2-10.6 7.6-13.6" stroke="#fff" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M14.6 63.5c.1 2 .5 3.6 1.1 5" stroke="#fff" strokeOpacity=".32" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <path d="M44.5 66c-1 5-4 9-8.5 11" stroke="#fff" strokeOpacity=".14" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        </svg>
        <button
          ref={chain}
          type="button"
          className="bulb-chain"
          aria-label="Pull the cord to switch light and dark theme"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onLostPointerCapture={up}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sim.current.vy = 8; fire(); } }}
        >
          <span className="bulb-string" />
          <span className="bulb-bead" />
        </button>
      </div>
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

export function DeskToys({ held, onPick }: { held: boolean; onPick: () => void }) {
  return (
    <div className="desk-toys">
      <SoundToggle />
      <Bulb />
      <Brush held={held} onPick={onPick} />
    </div>
  );
}
