"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevL, ChevR, ExpandIcon, LockIcon, PauseIcon, PlayIcon, ShrinkIcon } from "./ui-icons";
import { GithubIcon } from "./icons";
import { play } from "@/lib/sound";
import { fillBox } from "@/lib/fill";
import { imageVariant } from "@/data/image-variants";
import { TypedHeading } from "@/components/typed";

export type Reel = {
  slug: string; title: string; tagline: string; image: string; shape?: string;
  stack?: string[]; year?: string; href?: string; repo?: string; accent?: string; confidential?: boolean;
};

/** Time each slide stays up. The countdown ring's CSS animation IS the timer:
 *  it pauses on hover / off-screen / pause, and its animationend advances. */
const DUR = 6000;
/* fixed dust motes (no randomness → no hydration mismatch): [top%, delay s, duration s, size px] */
const MOTES: [number, number, number, number][] = [
  [42, 0, 5.2, 2], [55, 1.4, 6.1, 1.5], [48, 2.6, 4.8, 2.5], [60, 3.3, 5.6, 1.5], [37, 4.1, 6.4, 2],
  [52, 0.7, 5.9, 1], [45, 2.0, 4.4, 1.5], [58, 4.8, 5.1, 2], [40, 3.7, 6.8, 1], [50, 5.4, 5.4, 2],
  [34, 1.1, 6.6, 1.5], [63, 2.9, 5.0, 1], [47, 4.4, 6.2, 2.5], [56, 0.3, 4.6, 1],
];
const pad = (n: number) => String(n).padStart(2, "0");
const RM = "(prefers-reduced-motion: reduce)";
const reduced = () => typeof window !== "undefined" && matchMedia(RM).matches;
const subRm = (cb: () => void) => { const m = matchMedia(RM); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };

/* ---------- dominant colour of a slide (sampled once per image, cached) ---------- */
const toneCache = new Map<string, string>();
function sampleTone(src: string): Promise<string | null> {
  const hit = toneCache.get(src);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = 32; c.height = 20;
        const x = c.getContext("2d", { willReadFrequently: true });
        if (!x) return resolve(null);
        x.drawImage(img, 0, 0, 32, 20);
        const px = x.getImageData(0, 0, 32, 20).data;
        let r = 0, g = 0, b = 0, w = 0;
        for (let k = 0; k < px.length; k += 4) {
          const R = px[k], G = px[k + 1], B = px[k + 2];
          const max = Math.max(R, G, B), min = Math.min(R, G, B);
          const sat = max ? (max - min) / max : 0;
          const lum = max / 255;
          const wt = 0.08 + sat * sat * 3 * lum; // favour vivid, lit pixels over flat greys
          r += R * wt; g += G * wt; b += B * wt; w += wt;
        }
        let R = r / w, G = g / w, B = b / w;
        const m = Math.max(R, G, B, 1);
        const lift = Math.min(2.2, 210 / m); // normalise brightness so the light reads on dark
        R = Math.min(255, R * lift); G = Math.min(255, G * lift); B = Math.min(255, B * lift);
        const tone = `rgb(${R | 0} ${G | 0} ${B | 0})`;
        toneCache.set(src, tone);
        resolve(tone);
      } catch { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/* ---------- rolling counter digits ---------- */
function Digit({ d }: { d: number }) {
  return (
    <span className="dg" aria-hidden="true">
      <span className="dg-col" style={{ "--d": d } as CSSProperties}>
        {Array.from({ length: 10 }, (_, k) => <span key={k}>{k}</span>)}
      </span>
    </span>
  );
}
function Counter({ value, total }: { value: number; total: number }) {
  const s = pad(value);
  return (
    <p className="cine-count">
      <span className="visually-hidden">Project {value} of {total}</span>
      <span className="cine-count-now"><Digit d={+s[0]} /><Digit d={+s[1]} /></span>
      <span className="cine-count-of" aria-hidden="true">/ {pad(total)}</span>
    </p>
  );
}

/** A vintage 16mm projector, side view, facing right. Reels spin and the film runs via CSS. */
function ProjectorArt() {
  const reel = (cx: number, cy: number, r: number, cls: string) => (
    <g className={`pj-reel ${cls}`} style={{ transformOrigin: `${cx}px ${cy}px` }}>
      <circle cx={cx} cy={cy} r={r} fill="url(#pjReel)" />
      <circle cx={cx} cy={cy} r={r - 1.4} fill="none" stroke="rgba(255,255,255,.16)" strokeWidth=".9" />
      <circle cx={cx} cy={cy} r={r * 0.7} fill="url(#pjFilm)" />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <circle key={`r${k}`} cx={cx} cy={cy} r={r * (0.3 + k * 0.065)} fill="none" stroke="rgba(0,0,0,.35)" strokeWidth=".35" />
      ))}
      {[0, 120, 240].map((a) => (
        <path key={`h${a}`} d={`M${cx - r * 0.2} ${cy - r * 0.34}Q${cx} ${cy - r * 0.86} ${cx + r * 0.2} ${cy - r * 0.34}Z`} fill="#09090b" transform={`rotate(${a + 60} ${cx} ${cy})`} />
      ))}
      {[0, 120, 240].map((a) => (
        <rect key={`s${a}`} x={cx - 1.2} y={cy - r + 2} width="2.4" height={r - 6} rx="1.2" fill="url(#pjMetal)" opacity=".55" transform={`rotate(${a} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.17} fill="url(#pjMetal)" />
      <circle cx={cx} cy={cy} r={r * 0.06} fill="#111" />
    </g>
  );
  return (
    <svg className="pj-art" viewBox="0 0 240 190" aria-hidden="true">
      <defs>
        <linearGradient id="pjBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#55555e" /><stop offset=".14" stopColor="#393940" /><stop offset=".7" stopColor="#1f1f24" /><stop offset="1" stopColor="#141417" />
        </linearGradient>
        <linearGradient id="pjMetal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6f6f8" /><stop offset=".5" stopColor="#9a9ca3" /><stop offset="1" stopColor="#4b4c52" />
        </linearGradient>
        <linearGradient id="pjBarrel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#75767e" /><stop offset=".3" stopColor="#2e2e34" /><stop offset="1" stopColor="#0f0f11" />
        </linearGradient>
        <radialGradient id="pjReel" cx=".4" cy=".35" r=".75">
          <stop offset="0" stopColor="#43434b" /><stop offset="1" stopColor="#141417" />
        </radialGradient>
        <radialGradient id="pjFilm" cx=".5" cy=".5" r=".5">
          <stop offset=".35" stopColor="#3d2c1d" /><stop offset=".95" stopColor="#1e150e" /><stop offset="1" stopColor="#0c0907" />
        </radialGradient>
        <radialGradient id="pjGlass" cx=".35" cy=".35" r=".75">
          <stop offset="0" stopColor="#fffdf2" /><stop offset=".35" stopColor="#ffe9b0" /><stop offset="1" stopColor="#8f6f30" />
        </radialGradient>
        <radialGradient id="pjFlare" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fffaf0" stopOpacity=".95" /><stop offset=".25" stopColor="#ffe8b8" stopOpacity=".5" /><stop offset="1" stopColor="#ffe8b8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* contact shadow */}
      <ellipse cx="118" cy="183" rx="92" ry="5" fill="#000" opacity=".5" />
      {/* reel arms */}
      <path d="M78 114 62 52M138 114l30-46" stroke="url(#pjMetal)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="78" cy="114" r="3" fill="url(#pjMetal)" /><circle cx="138" cy="114" r="3" fill="url(#pjMetal)" />
      {/* film path: feed reel → sprockets → gate → take-up reel */}
      <path className="pj-film" d="M26 54C14 92 40 118 92 120L150 120C190 118 206 96 196 66" fill="none" stroke="#2c2016" strokeWidth="3.2" strokeLinecap="round" />
      <path className="pj-film-holes" d="M26 54C14 92 40 118 92 120L150 120C190 118 206 96 196 66" fill="none" stroke="#8a6b44" strokeWidth="1.1" strokeDasharray="1.6 3.2" />
      {reel(62, 52, 44, "pj-reel--a")}
      {reel(168, 66, 34, "pj-reel--b")}
      {/* sprocket wheels at the gate */}
      <g className="pj-sprocket" style={{ transformOrigin: "92px 120px" }}>
        <circle cx="92" cy="120" r="6" fill="url(#pjMetal)" />
        <path d="M92 114v12M86 120h12" stroke="#222" strokeWidth="1.2" />
      </g>
      <g className="pj-sprocket" style={{ transformOrigin: "150px 120px" }}>
        <circle cx="150" cy="120" r="6" fill="url(#pjMetal)" />
        <path d="M150 114v12M144 120h12" stroke="#222" strokeWidth="1.2" />
      </g>
      {/* body */}
      <rect x="30" y="112" width="164" height="62" rx="12" fill="url(#pjBody)" />
      <rect x="30.5" y="112.5" width="163" height="61" rx="11.5" fill="none" stroke="rgba(255,255,255,.12)" />
      <path d="M40 117h144" stroke="rgba(255,255,255,.24)" strokeLinecap="round" />
      {/* carry handle */}
      <path d="M98 112v-6a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v6" fill="none" stroke="#26262b" strokeWidth="4" />
      {/* vent grille */}
      {[0, 1, 2, 3, 4, 5, 6].map((k) => <rect key={k} x={46 + k * 7} y="132" width="3.2" height="28" rx="1.6" fill="#0c0c0e" opacity=".9" />)}
      {/* plate + rivets */}
      <rect x="104" y="128" width="40" height="13" rx="2.5" fill="#1a1a1e" stroke="rgba(255,255,255,.1)" />
      <text x="124" y="137.6" textAnchor="middle" fontSize="7" fontWeight="700" letterSpacing="1.4" fill="#a5b4fc" fontFamily="ui-monospace, monospace">RH·16</text>
      {[[36, 118], [188, 118], [36, 168], [188, 168]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.3" fill="url(#pjMetal)" />)}
      {/* knobs + LED */}
      <circle cx="118" cy="157" r="8" fill="url(#pjMetal)" />
      <circle cx="118" cy="157" r="2.4" fill="#2a2a2e" />
      <path d="M118 150v3" stroke="#2a2a2e" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="144" cy="157" r="5" fill="url(#pjMetal)" />
      <circle className="pj-led" cx="166" cy="160" r="2.4" />
      {/* lens barrel */}
      <rect x="192" y="118" width="26" height="22" rx="3.5" fill="url(#pjBarrel)" />
      <rect x="216" y="114" width="14" height="30" rx="3.5" fill="url(#pjBarrel)" />
      {[0, 1, 2].map((k) => <path key={k} d={`M${196 + k * 6} 121v16`} stroke="rgba(255,255,255,.14)" />)}
      <path d="M219 117h8" stroke="rgba(255,255,255,.3)" strokeLinecap="round" />
      <ellipse className="pj-glass" cx="231" cy="129" rx="3" ry="12.5" fill="url(#pjGlass)" />
      {/* lens flare */}
      <g className="pj-flare">
        <circle cx="233" cy="129" r="16" fill="url(#pjFlare)" />
        <ellipse cx="233" cy="129" rx="34" ry="1.1" fill="#fff6dc" opacity=".55" />
      </g>
      {/* feet */}
      <rect x="44" y="174" width="22" height="8" rx="2.5" fill="#141417" />
      <rect x="158" y="174" width="22" height="8" rx="2.5" fill="#141417" />
    </svg>
  );
}

export function Projector({ reels }: { reels: Reel[] }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState(false);
  const [visible, setVisible] = useState(false);
  const [adv, setAdv] = useState(0);
  const [full, setFull] = useState(false);
  const rm = useSyncExternalStore(subRm, reduced, () => false);
  const [tone, setTone] = useState<string | null>(null);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0, 1]));
  const powered = useRef(false);
  const drag = useRef<{ x: number; id: number } | null>(null);
  const raf = useRef(0);
  const iRef = useRef(0);

  const centerRail = useCallback((n: number) => {
    const r = rail.current;
    const el = r?.children[n] as HTMLElement | undefined;
    if (r && el) r.scrollTo({ left: el.offsetLeft - r.clientWidth / 2 + el.clientWidth / 2, behavior: reduced() ? "auto" : "smooth" });
  }, []);

  const show = useCallback((n: number, d?: number) => {
    const cur = iRef.current;
    const next = (n + reels.length) % reels.length;
    if (next === cur) return;
    iRef.current = next;
    setPrev(cur);
    setI(next);
    setDir(d ?? (n < cur ? -1 : 1));
    setAdv((a) => a + 1);
    setSeen((s) => new Set(s).add(next).add((next + 1) % reels.length));
    play("clack"); // in step with the gate sweep
    centerRail(next);
  }, [reels.length, centerRail]);

  const powerOn = useCallback((sound: boolean) => {
    if (powered.current) return;
    powered.current = true;
    setOn(true);
    setAdv((a) => a + 1);
    if (sound) play("projector");
  }, []);

  /* lights up by itself once it is well in view (silently) */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting && entry.intersectionRatio > 0.35) powerOn(false);
    }, { threshold: [0, 0.35] });
    io.observe(el);
    return () => io.disconnect();
  }, [powerOn]);

  /* ambient light takes the colour of the slide on screen */
  useEffect(() => {
    let live = true;
    const r = reels[i];
    sampleTone(r.image).then((t) => { if (live) setTone(t ?? r.accent ?? null); });
    return () => { live = false; };
  }, [i, reels]);

  /* fullscreen (native API, with an in-page fallback where it's missing, e.g. iPhone) */
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggleFull = () => {
    const el = stage.current;
    if (!el) return;
    powerOn(true);
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
    if (el.requestFullscreen) el.requestFullscreen().catch(() => setFull((f) => !f));
    else setFull((f) => !f);
  };
  useEffect(() => {
    if (!full || document.fullscreenElement) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setFull(false); };
    addEventListener("keydown", esc);
    document.documentElement.style.overflow = "hidden";
    return () => { removeEventListener("keydown", esc); document.documentElement.style.overflow = ""; };
  }, [full]);

  /* hover tilt (rAF-throttled, transform only via CSS vars) */
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !tilt.current || rm) return;
    const r = tilt.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      tilt.current?.style.setProperty("--ry", `${(x * 6 - 5).toFixed(2)}deg`);
      tilt.current?.style.setProperty("--rx", `${(-y * 5).toFixed(2)}deg`);
      tilt.current?.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
    });
  };
  const resetTilt = () => {
    cancelAnimationFrame(raf.current);
    tilt.current?.style.removeProperty("--ry");
    tilt.current?.style.removeProperty("--rx");
  };

  /* swipe / drag on the screen */
  const onDown = (e: React.PointerEvent) => { drag.current = { x: e.clientX, id: e.pointerId }; };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 40) { powerOn(true); show(iRef.current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
  };

  const go = (n: number, d?: number) => { powerOn(true); show(n, d); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1, 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1, -1); }
    else if (e.key === " " && e.target === e.currentTarget) { e.preventDefault(); powerOn(true); setPlaying((p) => !p); }
    else if (e.key.toLowerCase() === "f" && e.target === e.currentTarget) { e.preventDefault(); toggleFull(); }
  };

  const cur = reels[i];
  const running = on && playing && !hover && visible && !rm;
  const auto = on && playing && !rm;

  return (
    <section ref={root} className="showcase" aria-labelledby="work-title">
      <div className="sec-head">
        <TypedHeading id="work-title" className="sec-title" text="Projects" />
        <Link href="/work" className="sec-link">All {reels.length} <span className="arrow" aria-hidden="true">→</span></Link>
      </div>

      <div
        ref={stage}
        className={`cine${on ? " is-on" : ""}${running ? " is-playing" : ""}${full ? " is-full" : ""}`}
        style={{ "--amb": tone ?? cur.accent ?? "#ffe8b8" } as CSSProperties}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(true); }}
        onPointerLeave={() => { setHover(false); resetTilt(); }}
      >
        <div
          className="theater"
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Project showcase. Arrow keys change projects, space pauses, F goes full screen."
          onKeyDown={onKey}
          onPointerMove={onMove}
        >
          <span className="cine-amb" aria-hidden="true" />
          <span className="cine-floor" aria-hidden="true" />
          <span className="cine-curtain cine-curtain--l" aria-hidden="true" />
          <span className="cine-curtain cine-curtain--r" aria-hidden="true" />
          <span className="cine-valance" aria-hidden="true" />
          <span className="cine-vignette" aria-hidden="true" />

          <div className="pj">
            <ProjectorArt />
          </div>

          <div className="beam" aria-hidden="true">
            <span className="beam-cone" />
            <span className="beam-smoke"><i /><i /><i /></span>
            <span className="beam-dust">
              {MOTES.map(([t, d, s, z], k) => (
                <i key={k} style={{ top: `${t}%`, width: z, height: z, animationDelay: `${d}s`, animationDuration: `${s}s` }} />
              ))}
            </span>
          </div>

          <div className="screen-wrap" ref={tilt}>
            <div
              className={`screen${on ? "" : " is-dark"}`}
              onPointerDown={onDown}
              onPointerUp={onUp}
              onPointerCancel={() => { drag.current = null; }}
              style={{ ["--dir" as string]: dir }}
            >
              {reels.map((r, n) => (
                <div
                  key={r.slug}
                  className={`slide slide--${r.shape ?? "landscape"}${n === i ? " is-on" : ""}${n === prev ? " is-out" : ""}`}
                  data-adv={n === i || n === prev ? adv % 2 : undefined}
                  aria-hidden={n !== i}
                >
                  {seen.has(n) ? (
                    <Image src={r.image} alt={`${r.title} — ${r.tagline}`} {...fillBox()} sizes="(max-width: 700px) 80vw, (min-width: 1200px) 900px, 620px" draggable={false} />
                  ) : null}
                </div>
              ))}
              <span key={`gate-${adv}`} className="gate" aria-hidden="true" />
              <span className="grain" aria-hidden="true" />
              <span className="glare" aria-hidden="true" />
              <div className="screen-idle">Lights down…</div>
            </div>
            <span className="screen-reflect" aria-hidden="true" />
          </div>

          <button type="button" className="cine-full" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Full screen"} aria-pressed={full}>
            {full ? <ShrinkIcon /> : <ExpandIcon />}
          </button>
        </div>

        <div className="cine-info">
          <div className="cine-meta" aria-live="polite">
            <Counter value={i + 1} total={reels.length} />
            <div key={`m-${i}`} className="cine-text">
              <h3 className="cine-title">
                {cur.title}
                {cur.year ? <span className="cine-year">{cur.year}</span> : null}
              </h3>
              <p className="cine-tag">{cur.tagline}</p>
              <p className="cine-chips">
                {cur.confidential ? <span className="chip chip--nda"><LockIcon /> Confidential · NDA</span> : null}
                {(cur.stack ?? []).slice(0, 4).map((t) => <span key={t} className="chip">{t}</span>)}
              </p>
              <p className="cine-links">
                <Link href={`/work/${cur.slug}`} className="btn btn-solid btn-sm">{cur.confidential ? "About" : "Case study"} <span className="arrow" aria-hidden="true">→</span></Link>
                {cur.href && !cur.confidential ? <a href={cur.href} target="_blank" rel="noopener noreferrer" className="btn btn-sm">Live ↗</a> : null}
                {cur.repo ? <a href={cur.repo} target="_blank" rel="noopener noreferrer" className="btn btn-sm"><GithubIcon /> GitHub</a> : null}
              </p>
            </div>
          </div>
          <div className="reel-ctrl">
            <button type="button" className="reel-btn" aria-label="Previous project" onClick={() => go(i - 1, -1)}><ChevL /></button>
            <button
              type="button"
              className={`reel-btn reel-btn--main${auto ? " has-ring" : ""}`}
              aria-label={playing ? "Pause slideshow" : "Play slideshow"}
              onClick={() => { powerOn(true); setPlaying((p) => !p); }}
            >
              {auto ? (
                <svg className="ring" viewBox="0 0 44 44" aria-hidden="true">
                  <circle cx="22" cy="22" r="20" className="ring-bg" />
                  <circle
                    key={`ring-${i}-${adv}`}
                    cx="22" cy="22" r="20" pathLength={1}
                    className={`ring-fg${running ? "" : " is-paused"}`}
                    style={{ animationDuration: `${DUR}ms` }}
                    onAnimationEnd={() => show(iRef.current + 1, 1)}
                  />
                </svg>
              ) : null}
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button type="button" className="reel-btn" aria-label="Next project" onClick={() => go(i + 1, 1)}><ChevR /></button>
          </div>
        </div>

        <div className="rail" ref={rail} role="tablist" aria-label="All projects">
          {reels.map((r, n) => (
            <button
              key={r.slug}
              type="button"
              role="tab"
              aria-selected={n === i}
              aria-label={`${pad(n + 1)} ${r.title}`}
              className="rail-frame"
              onClick={() => go(n)}
            >
              <span className="rail-img">
                <Image src={imageVariant(r.image, 320)} alt="" aria-hidden="true" {...fillBox(160, 100)} sizes="150px" loading="lazy" />
              </span>
              <span className="rail-n" aria-hidden="true">{pad(n + 1)}</span>
              <span className="rail-t" aria-hidden="true">{r.title}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
