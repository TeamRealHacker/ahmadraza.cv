"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevL, ChevR, PauseIcon, PlayIcon } from "./ui-icons";
import { play } from "@/lib/sound";

export type Reel = { slug: string; title: string; tagline: string; image: string; shape?: string };

const DUR = 5200;
/* fixed dust motes (no randomness → no hydration mismatch) */
const MOTES = [[46, 70, 0], [52, 60, 2.1], [40, 82, 4.3], [58, 76, 1.2], [49, 90, 6.1], [55, 66, 3.4], [44, 58, 7.2], [61, 84, 5.5]];

export function Projector({ reels }: { reels: Reel[] }) {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(false);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState(false);
  const [visible, setVisible] = useState(false);
  const [flick, setFlick] = useState(0);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));
  const cards = useRef<HTMLDivElement>(null);
  const auto = useRef(false);

  const show = useCallback((n: number, sound = false) => {
    const next = (n + reels.length) % reels.length;
    setI(next);
    setFlick((f) => f + 1);
    setSeen((s) => new Set(s).add(next).add((next + 1) % reels.length));
    if (sound) play("clack");
    const card = cards.current?.children[next] as HTMLElement | undefined;
    if (card && cards.current) cards.current.scrollTo({ left: card.offsetLeft - 8, behavior: "smooth" });
  }, [reels.length]);

  const powerOn = useCallback((sound: boolean) => {
    setOpen(true);
    if (sound) play("folder");
    window.setTimeout(() => {
      setOn(true);
      setFlick((f) => f + 1);
      setSeen((s) => new Set(s).add(1));
      if (sound) play("projector");
    }, 380);
  }, []);

  /* opens by itself the first time it scrolls into view (silently) */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting && entry.intersectionRatio > 0.35 && !auto.current) { auto.current = true; powerOn(false); }
    }, { threshold: [0, 0.35] });
    io.observe(el);
    return () => io.disconnect();
  }, [powerOn]);

  /* slideshow */
  useEffect(() => {
    if (!on || !playing || hover || !visible) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => show(i + 1), DUR);
    return () => window.clearTimeout(t);
  }, [on, playing, hover, visible, i, show]);

  const toggleFolder = () => {
    auto.current = true;
    if (open) { setOpen(false); setOn(false); play("folder"); }
    else powerOn(true);
  };

  const cur = reels[i];

  return (
    <section ref={root} className={`showcase${open ? " is-open" : ""}`} aria-labelledby="work-title">
      <div className="sec-head">
        <h2 id="work-title" className="sec-title">Projects</h2>
        <Link href="/work" className="sec-link">All {reels.length} <span className="arrow" aria-hidden="true">→</span></Link>
      </div>

      <div
        className={`stage${on ? " is-on" : ""}${playing && !hover ? " is-playing" : ""}`}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(true); }}
        onPointerLeave={() => setHover(false)}
      >
        <div className={`screen${on ? "" : " is-dark"}`} data-f={flick ? flick % 2 : undefined}>
          {reels.map((r, n) => (
            <div key={r.slug} className={`slide slide--${r.shape ?? "landscape"}${n === i ? " is-on" : ""}`} aria-hidden={n !== i}>
              {seen.has(n) ? (
                <Image src={r.image} alt={`${r.title} — ${r.tagline}`} fill sizes="(max-width: 700px) 92vw, 620px" />
              ) : null}
            </div>
          ))}
          <div className="screen-idle">Open the folder to start the show</div>
        </div>

        <div className="beam-row" aria-hidden="true">
          <span className="beam" />
          <span className="dust">
            {MOTES.map(([x, y, d], k) => <i key={k} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}
          </span>
          <span className="projector"><span className="lens" /><span className="projector-led" /></span>
        </div>

        <div className="reel-caption">
          <div style={{ minWidth: 0 }}>
            <p className="reel-title">{on ? cur.title : "Projects"}</p>
            <p className="reel-tag">
              {on ? (
                <Link href={`/work/${cur.slug}`} className="reel-open">{cur.tagline} <span className="arrow" aria-hidden="true">→</span></Link>
              ) : (
                "Apps, AI tools and websites"
              )}
            </p>
          </div>
          <div className="reel-ctrl">
            <button type="button" className="reel-btn" aria-label="Previous project" onClick={() => { if (!on) powerOn(true); else show(i - 1, true); }}><ChevL /></button>
            <button type="button" className="reel-btn" aria-label={playing ? "Pause slideshow" : "Play slideshow"} onClick={() => { if (!on) powerOn(true); setPlaying((p) => !p); }}>
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button type="button" className="reel-btn" aria-label="Next project" onClick={() => { if (!on) powerOn(true); else show(i + 1, true); }}><ChevR /></button>
          </div>
        </div>
        <div className="reel-progress" aria-hidden="true"><i key={`${i}-${playing}-${hover}`} style={{ ["--dur" as string]: `${DUR}ms` }} /></div>
      </div>

      <div className="drawer">
        <button type="button" className="folder" aria-expanded={open} aria-controls="reel-cards" aria-label={open ? "Close the projects folder" : "Open the projects folder"} onClick={toggleFolder}>
          <span className="folder-back" />
          <span className="folder-paper" />
          <span className="folder-paper" />
          <span className="folder-front" />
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
