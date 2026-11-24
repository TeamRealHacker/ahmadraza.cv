"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A muted, looping screen recording layered over the project's crisp still.
 * - mode "hover": plays only while a fine pointer hovers (or keyboard focuses)
 *   the visual it sits in; nothing is fetched until the first hover.
 * - mode "auto": plays while on screen; fetched only when near the viewport.
 * Always paused off-screen / in a hidden tab, and never loaded with reduced
 * motion or Save-Data — the still image is the content, the video a bonus.
 */
export function LazyVideo({ src, label, startAt = 1.2, mode = "auto" }: { src: string; label: string; startAt?: number; mode?: "auto" | "hover" }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [armed, setArmed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || nav.connection?.saveData) return;
    const play = () => { v.muted = true; v.play().catch(() => {}); };

    if (mode === "hover") {
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      const host = v.parentElement?.closest(".media") ?? v.parentElement;
      if (!host) return;
      const enter = () => { setArmed(true); play(); };
      const leave = () => { v.pause(); setReady(false); };
      host.addEventListener("pointerenter", enter);
      host.addEventListener("focusin", enter);
      host.addEventListener("pointerleave", leave);
      host.addEventListener("focusout", leave);
      return () => {
        host.removeEventListener("pointerenter", enter);
        host.removeEventListener("focusin", enter);
        host.removeEventListener("pointerleave", leave);
        host.removeEventListener("focusout", leave);
      };
    }

    let inView = false;
    const sync = () => (inView && !document.hidden ? play() : v.pause());
    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        if (inView) setArmed(true);
        sync();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(v);
    document.addEventListener("visibilitychange", sync);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, [mode]);

  return (
    <video
      ref={ref}
      className={`media-video ${ready ? "is-ready" : ""}`}
      src={armed ? `${src}#t=${startAt}` : undefined}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      aria-label={label}
      onPlaying={() => setReady(true)}
      onLoadedData={(e) => { e.currentTarget.muted = true; e.currentTarget.play().catch(() => {}); }}
    />
  );
}
