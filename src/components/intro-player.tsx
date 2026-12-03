"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Floating "watch my intro" button (bottom-right corner) that opens a
 * liquid-glass custom player. Nothing about the video is fetched until the
 * button is pressed (only a ~2 KB thumbnail sits behind the glass), so the
 * page's performance budget is untouched. No autoplay: it plays, with sound,
 * on the click that opens it.
 */
const SRC = "/videos/intro-720.mp4";
const POSTER = "/images/intro-poster.jpg";
const THUMB = "/images/intro-thumb.jpg";

const fmt = (t: number) => {
  if (!Number.isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

function PlayGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M8.2 5.6c0-1.1 1.2-1.8 2.2-1.2l8.6 5.4c.9.6.9 1.9 0 2.5l-8.6 5.4c-1 .6-2.2-.1-2.2-1.2V5.6Z" fill="currentColor" />
    </svg>
  );
}
function PauseGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="6.5" y="5" width="4" height="14" rx="1.6" fill="currentColor" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.6" fill="currentColor" />
    </svg>
  );
}
function VolumeGlyph({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor" stroke="none" />
      {muted ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <>
          <path d="M15.5 9a4 4 0 0 1 0 6" />
          <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
        </>
      )}
    </svg>
  );
}
function FullGlyph({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {on ? (
        <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
      ) : (
        <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      )}
    </svg>
  );
}
function CloseGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </svg>
  );
}

function Player({ origin, onClose }: { origin: DOMRect | null; onClose: () => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const closing = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(28);
  const [buffered, setBuffered] = useState(0);
  const [full, setFull] = useState(false);
  const [idle, setIdle] = useState(false);
  const [ended, setEnded] = useState(false);

  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* FLIP from the corner button into the centred panel */
  const flip = useCallback(
    (dir: "in" | "out") => {
      const p = panelRef.current;
      const w = wrapRef.current;
      if (!p || !w || reduced || !origin || typeof p.animate !== "function") return null;
      const r = p.getBoundingClientRect();
      const s = Math.max(origin.width / r.width, 0.08);
      const dx = origin.left + origin.width / 2 - (r.left + r.width / 2);
      const dy = origin.top + origin.height / 2 - (r.top + r.height / 2);
      const from = { transform: `translate(${dx}px, ${dy}px) scale(${s})`, borderRadius: "50%", opacity: 0.4 };
      const to = { transform: "none", borderRadius: "28px", opacity: 1 };
      const frames = dir === "in" ? [from, to] : [to, from];
      w.animate(dir === "in" ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: dir === "in" ? 320 : 260, easing: "ease", fill: "forwards" });
      return p.animate(frames, { duration: dir === "in" ? 520 : 340, easing: dir === "in" ? "cubic-bezier(.22,1.12,.36,1)" : "cubic-bezier(.65,0,.35,1)", fill: "forwards" });
    },
    [origin, reduced],
  );

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    videoRef.current?.pause();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    const a = flip("out");
    if (a) a.finished.then(onClose, onClose);
    else onClose();
  }, [flip, onClose]);

  /* open: animate, lock scroll, play with sound (fall back to muted if the browser refuses) */
  useEffect(() => {
    flip("in");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const v = videoRef.current;
    if (v) {
      v.muted = false;
      v.play().catch(() => {
        v.muted = true;
        setMuted(true);
        v.play().catch(() => {});
      });
    }
    return () => { document.body.style.overflow = prevOverflow; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggle = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) v.play().catch(() => {});
    else v.pause();
  }, []);
  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }, []);
  const toggleFull = useCallback(() => {
    const st = stageRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    const v = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
    if (st?.requestFullscreen) st.requestFullscreen().catch(() => {});
    else if (st?.webkitRequestFullscreen) st.webkitRequestFullscreen();
    else v?.webkitEnterFullscreen?.(); // iPhone Safari
  }, []);
  const seekBy = (d: number) => {
    const v = videoRef.current;
    if (v) v.currentTime = Math.min(Math.max(0, v.currentTime + d), v.duration || dur);
  };

  /* controls fade while playing and the pointer rests */
  const wake = useCallback(() => {
    setIdle(false);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setIdle(true), 2600);
  }, []);
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  /* keyboard: Esc closes, Tab is trapped, Space/K/M/F/arrows drive the player */
  const onKeyDown = (e: React.KeyboardEvent) => {
    wake();
    const tag = (e.target as HTMLElement).tagName;
    if (e.key === "Escape") {
      if (document.fullscreenElement) return; // the browser exits fullscreen first
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "Tab") {
      const nodes = panelRef.current?.querySelectorAll<HTMLElement>("button, input");
      if (!nodes || !nodes.length) return;
      const list = Array.from(nodes).filter((n) => !n.hasAttribute("disabled") && n.tabIndex !== -1);
      const first = list[0], last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (tag === "INPUT") return; // the scrubber handles its own arrows
    const k = e.key.toLowerCase();
    if (k === " " && tag === "BUTTON") return; // let the focused button act
    if (k === " " || k === "k") { e.preventDefault(); toggle(); }
    else if (k === "m") { e.preventDefault(); toggleMute(); }
    else if (k === "f") { e.preventDefault(); toggleFull(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); seekBy(5); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); seekBy(-5); }
  };

  const pct = dur ? (time / dur) * 100 : 0;
  const showChrome = !playing || !idle;

  return createPortal(
    <div ref={wrapRef} className="ip-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div
        ref={panelRef}
        className="ip-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Ahmad Raza — intro video"
        onKeyDown={onKeyDown}
      >
        <div
          ref={stageRef}
          className={`ip-stage ${showChrome ? "" : "is-idle"} ${full ? "is-full" : ""}`}
          onPointerMove={wake}
          onPointerDown={wake}
        >
          <video
            ref={videoRef}
            className="ip-video"
            src={SRC}
            poster={POSTER}
            playsInline
            preload="auto"
            disablePictureInPicture
            aria-label="Intro video: I'm Ahmad Raza, MrReal, full stack developer and designer"
            onClick={toggle}
            onPlay={() => { setPlaying(true); setEnded(false); wake(); }}
            onPause={() => setPlaying(false)}
            onEnded={() => { setPlaying(false); setEnded(true); }}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 28)}
            onProgress={(e) => {
              const v = e.currentTarget;
              if (v.buffered.length && v.duration) setBuffered((v.buffered.end(v.buffered.length - 1) / v.duration) * 100);
            }}
            onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
          />

          <button ref={closeRef} type="button" className="ip-glass ip-close" onClick={close} aria-label="Close intro video">
            <CloseGlyph />
          </button>

          <button
            type="button"
            className={`ip-glass ip-big ${playing ? "is-hidden" : ""}`}
            onClick={toggle}
            aria-label={ended ? "Replay intro video" : "Play intro video"}
            tabIndex={playing ? -1 : 0}
          >
            <PlayGlyph />
          </button>

          <div className="ip-glass ip-bar" onPointerDown={(e) => e.stopPropagation()}>
            <button type="button" className="ip-btn" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
              {playing ? <PauseGlyph /> : <PlayGlyph />}
            </button>
            <span className="ip-time" aria-hidden="true">{fmt(time)}</span>
            <div className="ip-track" style={{ "--p": `${pct}%`, "--b": `${buffered}%` } as React.CSSProperties}>
              <input
                type="range"
                className="ip-range"
                min={0}
                max={dur || 28}
                step={0.05}
                value={time}
                aria-label="Seek"
                aria-valuetext={`${fmt(time)} of ${fmt(dur)}`}
                onChange={(e) => {
                  const v = videoRef.current;
                  const t = Number(e.target.value);
                  if (v) v.currentTime = t;
                  setTime(t);
                }}
              />
            </div>
            <span className="ip-time" aria-hidden="true">{fmt(dur)}</span>
            <button type="button" className={`ip-btn ${muted ? "is-alert" : ""}`} onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"} aria-pressed={muted}>
              <VolumeGlyph muted={muted} />
            </button>
            <button type="button" className="ip-btn" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Full screen"}>
              <FullGlyph on={full} />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function IntroPlayer() {
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState<DOMRect | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  /* rendered into <body>: the page wrapper animates with a transform, which
     would otherwise pin a position:fixed child to it instead of the viewport */
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);

  const onClose = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => btnRef.current?.focus({ preventScroll: true }));
  }, []);

  if (!host) return null;
  return createPortal(
    <>
      <button
        ref={btnRef}
        type="button"
        className={`ip-fab ${open ? "is-open" : ""}`}
        aria-label="Watch my intro video (28 seconds, with sound)"
        aria-haspopup="dialog"
        onClick={() => {
          setOrigin(btnRef.current?.getBoundingClientRect() ?? null);
          setOpen(true);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="ip-fab-media" aria-hidden="true">
          <img className="ip-fab-thumb" src={THUMB} alt="" aria-hidden="true" width={160} height={160} loading="lazy" decoding="async" />
        </span>
        <span className="ip-fab-glass" aria-hidden="true" />
        <span className="ip-fab-icon" aria-hidden="true"><PlayGlyph /></span>
        <span className="ip-fab-tip" aria-hidden="true">Watch intro <em>0:28</em></span>
      </button>
      {open && <Player origin={origin} onClose={onClose} />}
    </>,
    host,
  );
}
