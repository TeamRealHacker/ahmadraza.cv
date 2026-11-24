"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevL, ChevR, PauseIcon, PlayIcon } from "./ui-icons";
import { play } from "@/lib/sound";

export type Reel = { slug: string; title: string; tagline: string; image: string; shape?: string };

const DUR = 5600;
/* fixed dust motes (no randomness → no hydration mismatch): [top%, delay s, duration s, size px] */
const MOTES: [number, number, number, number][] = [
  [42, 0, 5.2, 2], [55, 1.4, 6.1, 1.5], [48, 2.6, 4.8, 2.5], [60, 3.3, 5.6, 1.5], [37, 4.1, 6.4, 2],
  [52, 0.7, 5.9, 1], [45, 2.0, 4.4, 1.5], [58, 4.8, 5.1, 2], [40, 3.7, 6.8, 1], [50, 5.4, 5.4, 2],
];
const pad = (n: number) => String(n).padStart(2, "0");

/** A small vintage 16mm projector, side view, facing right. Reels spin via CSS. */
function ProjectorArt() {
  const spokes = (cx: number, cy: number, r: number) => (
    <g className="pj-reel" style={{ transformOrigin: `${cx}px ${cy}px` }}>
      <circle cx={cx} cy={cy} r={r} fill="url(#pjReel)" />
      <circle cx={cx} cy={cy} r={r - 1.2} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth=".8" />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="url(#pjFilm)" />
      {[0, 120, 240].map((a) => (
        <ellipse key={`h${a}`} cx={cx} cy={cy - r * 0.62} rx={r * 0.17} ry={r * 0.22} fill="#0b0b0d" transform={`rotate(${a + 60} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.16} fill="url(#pjMetal)" />
      <circle cx={cx} cy={cy} r={r * 0.05} fill="#111" />
    </g>
  );
  return (
    <svg className="pj-art" viewBox="0 0 170 150" aria-hidden="true">
      <defs>
        <linearGradient id="pjBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a4a52" /><stop offset=".18" stopColor="#34343a" /><stop offset="1" stopColor="#17171a" />
        </linearGradient>
        <linearGradient id="pjMetal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f4f6" /><stop offset=".5" stopColor="#9a9ca3" /><stop offset="1" stopColor="#4b4c52" />
        </linearGradient>
        <linearGradient id="pjBarrel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b6c73" /><stop offset=".35" stopColor="#2b2b30" /><stop offset="1" stopColor="#101012" />
        </linearGradient>
        <radialGradient id="pjReel" cx=".4" cy=".35" r=".7">
          <stop offset="0" stopColor="#3c3c43" /><stop offset="1" stopColor="#141417" />
        </radialGradient>
        <radialGradient id="pjFilm" cx=".5" cy=".5" r=".5">
          <stop offset=".3" stopColor="#3a2a1c" /><stop offset=".95" stopColor="#1d140d" /><stop offset="1" stopColor="#0c0907" />
        </radialGradient>
        <radialGradient id="pjGlass" cx=".35" cy=".35" r=".7">
          <stop offset="0" stopColor="#fffbe8" /><stop offset=".35" stopColor="#ffe7a8" /><stop offset="1" stopColor="#9a7a3a" />
        </radialGradient>
      </defs>
      {/* contact shadow */}
      <ellipse cx="82" cy="142" rx="62" ry="4" fill="#000" opacity=".45" />
      {/* reel arms */}
      <path d="M58 92L46 44M96 92l20-40" stroke="url(#pjMetal)" strokeWidth="3" strokeLinecap="round" />
      {/* film path (feed loops) */}
      <path className="pj-film" d="M30 44C22 70 40 86 62 94M132 52c10 22-4 36-24 42" fill="none" stroke="#2a1f16" strokeWidth="2.2" />
      {spokes(46, 44, 32)}
      {spokes(118, 52, 26)}
      {/* body */}
      <rect x="22" y="88" width="112" height="44" rx="9" fill="url(#pjBody)" />
      <rect x="22.5" y="88.5" width="111" height="43" rx="8.5" fill="none" stroke="rgba(255,255,255,.12)" />
      <path d="M30 92h96" stroke="rgba(255,255,255,.22)" strokeLinecap="round" />
      {/* vent grille */}
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={36 + k * 7} y="104" width="3" height="18" rx="1.5" fill="#0d0d0f" opacity=".85" />)}
      {/* knob + badge */}
      <circle cx="96" cy="112" r="7" fill="url(#pjMetal)" />
      <circle cx="96" cy="112" r="2" fill="#2a2a2e" />
      <circle className="pj-led" cx="116" cy="122" r="2" />
      {/* lens barrel */}
      <rect x="132" y="98" width="22" height="18" rx="3" fill="url(#pjBarrel)" />
      <rect x="152" y="95" width="10" height="24" rx="3" fill="url(#pjBarrel)" />
      <path d="M135 101h16M154 98h6" stroke="rgba(255,255,255,.25)" strokeLinecap="round" />
      <ellipse className="pj-glass" cx="162" cy="107" rx="2.6" ry="10" fill="url(#pjGlass)" />
      {/* feet */}
      <rect x="32" y="132" width="16" height="7" rx="2" fill="#151518" />
      <rect x="108" y="132" width="16" height="7" rx="2" fill="#151518" />
    </svg>
  );
}

export function Projector({ reels }: { reels: Reel[] }) {
  const root = useRef<HTMLElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const folderRef = useRef<HTMLButtonElement>(null);
  const pjRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(false);
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState(false);
  const [visible, setVisible] = useState(false);
  const [adv, setAdv] = useState(0);
  const [fly, setFly] = useState<{ x: number; y: number; k: number } | null>(null);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));
  const cards = useRef<HTMLDivElement>(null);
  const auto = useRef(false);
  const drag = useRef<{ x: number; id: number } | null>(null);
  const raf = useRef(0);

  const iRef = useRef(0);
  const show = useCallback((n: number, sound = false, d?: number) => {
    const cur = iRef.current;
    const next = (n + reels.length) % reels.length;
    if (next === cur) return;
    iRef.current = next;
    setPrev(cur);
    setI(next);
    setDir(d ?? (n < cur ? -1 : 1));
    setAdv((a) => a + 1);
    setSeen((s) => new Set(s).add(next).add((next + 1) % reels.length));
    if (sound) play("clack");
    const card = cards.current?.children[next] as HTMLElement | undefined;
    if (card && cards.current) cards.current.scrollTo({ left: card.offsetLeft - 8, behavior: "smooth" });
  }, [reels.length]);

  const powerOn = useCallback((sound: boolean) => {
    setOpen(true);
    if (sound) play("folder");
    /* frames fly from the folder into the projector */
    const f = folderRef.current?.getBoundingClientRect();
    const p = pjRef.current?.getBoundingClientRect();
    if (f && p && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setFly({ x: p.left + p.width * 0.35 - (f.left + f.width / 2), y: p.top + p.height * 0.3 - (f.top + f.height / 2), k: Date.now() });
      window.setTimeout(() => setFly(null), 1100);
    }
    window.setTimeout(() => {
      setOn(true);
      setAdv((a) => a + 1);
      setSeen((s) => new Set(s).add(1));
      if (sound) play("projector");
    }, f && p ? 620 : 300);
  }, []);

  /* opens by itself the first time it scrolls well into view (silently) */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting && entry.intersectionRatio > 0.45 && !auto.current) { auto.current = true; powerOn(false); }
    }, { threshold: [0, 0.45] });
    io.observe(el);
    return () => io.disconnect();
  }, [powerOn]);

  /* slideshow */
  useEffect(() => {
    if (!on || !playing || hover || !visible) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => show(i + 1, false, 1), DUR);
    return () => window.clearTimeout(t);
  }, [on, playing, hover, visible, i, show]);

  const toggleFolder = () => {
    auto.current = true;
    if (open) { setOpen(false); setOn(false); play("folder"); }
    else powerOn(true);
  };

  /* hover tilt (rAF-throttled, transform only via CSS vars) */
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !tilt.current) return;
    const r = tilt.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      tilt.current?.style.setProperty("--ry", `${(x * 7 - 6).toFixed(2)}deg`);
      tilt.current?.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
      tilt.current?.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
    });
  };
  const resetTilt = () => {
    cancelAnimationFrame(raf.current);
    tilt.current?.style.removeProperty("--ry");
    tilt.current?.style.removeProperty("--rx");
  };

  /* swipe / drag */
  const onDown = (e: React.PointerEvent) => { drag.current = { x: e.clientX, id: e.pointerId }; };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !on) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1), true, dx < 0 ? 1 : -1);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); if (!on) powerOn(true); else show(i + 1, true, 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); if (!on) powerOn(true); else show(i - 1, true, -1); }
    else if (e.key === " " && e.target === e.currentTarget) { e.preventDefault(); if (!on) powerOn(true); setPlaying((p) => !p); }
  };

  const cur = reels[i];

  return (
    <section ref={root} className={`showcase${open ? " is-open" : ""}`} aria-labelledby="work-title">
      <div className="sec-head">
        <h2 id="work-title" className="sec-title">Projects</h2>
        <Link href="/work" className="sec-link">All {reels.length} <span className="arrow" aria-hidden="true">→</span></Link>
      </div>

      <div
        className={`theater${on ? " is-on" : ""}${playing && !hover ? " is-playing" : ""}`}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Project showcase. Use the arrow keys to change projects."
        onKeyDown={onKey}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(true); }}
        onPointerLeave={() => { setHover(false); resetTilt(); }}
        onPointerMove={onMove}
      >
        <div className="pj" ref={pjRef}>
          <ProjectorArt />
        </div>

        <div className="beam" aria-hidden="true">
          <span className="beam-cone" />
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
                  <Image src={r.image} alt={`${r.title} — ${r.tagline}`} fill sizes="(max-width: 700px) 70vw, 460px" draggable={false} />
                ) : null}
              </div>
            ))}
            <span key={`gate-${adv}`} className="gate" aria-hidden="true" />
            <span className="grain" aria-hidden="true" />
            <span className="glare" aria-hidden="true" />
            <div className="screen-idle">Open the folder to start the show</div>
          </div>
        </div>
      </div>

      <div className="reel-caption">
        <div className="reel-text" aria-live="polite">
          <p className="reel-index"><span>{on ? pad(i + 1) : "00"}</span> / {pad(reels.length)}</p>
          <p key={`t-${on ? i : "off"}`} className="reel-title">{on ? cur.title : "Selected work"}</p>
          <p key={`s-${on ? i : "off"}`} className="reel-tag">
            {on ? (
              <Link href={`/work/${cur.slug}`} className="reel-open">{cur.tagline} <span className="arrow" aria-hidden="true">→</span></Link>
            ) : (
              "Apps, AI tools and websites"
            )}
          </p>
        </div>
        <div className="reel-ctrl">
          <button type="button" className="reel-btn" aria-label="Previous project" onClick={() => { if (!on) powerOn(true); else show(i - 1, true, -1); }}><ChevL /></button>
          <button type="button" className="reel-btn reel-btn--main" aria-label={playing ? "Pause slideshow" : "Play slideshow"} onClick={() => { if (!on) powerOn(true); setPlaying((p) => !p); }}>
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button type="button" className="reel-btn" aria-label="Next project" onClick={() => { if (!on) powerOn(true); else show(i + 1, true, 1); }}><ChevR /></button>
        </div>
      </div>
      <div className={`reel-dots${on && playing && !hover ? " is-playing" : ""}`} role="tablist" aria-label="Choose project">
        {reels.map((r, n) => (
          <button
            key={r.slug}
            type="button"
            role="tab"
            aria-selected={on && n === i}
            aria-label={r.title}
            className={`reel-dot${on && n < i ? " is-past" : ""}`}
            onClick={() => { if (!on) powerOn(true); show(n, true); }}
          >
            {on && n === i ? <i key={`${i}-${playing}-${hover}`} style={{ ["--dur" as string]: `${DUR}ms` }} /> : null}
          </button>
        ))}
      </div>

      <div className="drawer">
        <button ref={folderRef} type="button" className="folder" aria-expanded={open} aria-controls="reel-cards" aria-label={open ? "Close the projects folder" : "Open the projects folder"} onClick={toggleFolder}>
          <span className="folder-back" />
          <span className="folder-paper" />
          <span className="folder-paper" />
          <span className="folder-front" />
          {fly ? (
            <span key={fly.k} className="flyers" style={{ ["--fx" as string]: `${fly.x}px`, ["--fy" as string]: `${fly.y}px` }} aria-hidden="true">
              {[0, 1, 2].map((k) => <i key={k} style={{ ["--k" as string]: k }} />)}
            </span>
          ) : null}
        </button>
        <p className="folder-hint"><b>{reels.length} projects</b>{open ? "Pick one to project it" : "Tap the folder to open"}</p>
      </div>

      <div className="cards" id="reel-cards" ref={cards} role="list">
        {reels.map((r, n) => (
          <button
            key={r.slug}
            type="button"
            role="listitem"
            className="card"
            style={{ ["--i" as string]: n }}
            aria-current={on && n === i}
            aria-label={`Project ${r.title}`}
            tabIndex={open ? 0 : -1}
            onClick={() => { if (!on) powerOn(true); show(n, true); }}
          >
            <span className="card-img">
              {open ? <Image src={r.image} alt="" fill sizes="150px" /> : null}
            </span>
            <span className="card-t">{r.title}</span>
            <span className="card-s">{r.tagline}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
