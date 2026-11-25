"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { SKIES, SKY_STORAGE_KEY, type SkyId } from "@/data/skies";
import { SKY_EVENT, isValidSky, setSkyTheme } from "@/lib/sky";

/** Accretion-disk glow per sky. Space keeps the site's signal orange. */
const GLOW: Record<SkyId, string> = {
  space: "#ff7a45",
  redmoon: "#ff4d3a",
  sun: "#ffb547",
  sunset: "#ff7d6b",
  midnight: "#5fd3ff",
};

function SkyPicture({ sky, priority }: { sky: SkyId; priority: boolean }) {
  /* Pre-sized, pre-compressed posters (public/images/sky): the sky is dark
     and veiled, so 6–107 KB per size is plenty and nothing waits on the
     image optimizer. This is the hero's LCP image. */
  const base = `/images/sky/${sky}`;
  return (
    <picture>
      <source media="(min-width: 700px)" srcSet={`${base}-1000.webp 1000w, ${base}-1600.webp 1600w`} sizes="100vw" />
      <img
        src={`${base}-640.webp`}
        alt=""
        width={640}
        height={640}
        className="hx-bg-img"
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
      />
    </picture>
  );
}

/**
 * Tiny starfield: ~140 stars with depth, pointer parallax, twinkle and an
 * occasional shooting star. Starts on idle, pauses off-screen / hidden tab,
 * capped at 1.5x DPR. Never runs with reduced motion or on low-power devices
 * (the sky photo already has stars, so nothing is lost).
 */
function useStarfield(canvasRef: React.RefObject<HTMLCanvasElement | null>, hostRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      nav.connection?.saveData ||
      (nav.hardwareConcurrency ?? 8) <= 2 ||
      (nav.deviceMemory ?? 8) <= 2
    ) return;

    let raf = 0;
    let running = false;
    let visible = true;
    let w = 0, h = 0, dpr = 1;
    let px = 0, py = 0, tx = 0, ty = 0;
    type Star = { x: number; y: number; z: number; r: number; t: number };
    let stars: Star[] = [];
    let shoot: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    let nextShoot = performance.now() + 2500;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = rect.width; h = rect.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const count = w < 700 ? 70 : 140;
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h * 0.85, z: 0.2 + Math.random() * 0.8,
        r: 0.4 + Math.random() * 1.1, t: Math.random() * Math.PI * 2,
      }));
    };

    const draw = (now: number) => {
      raf = 0;
      if (!running) return;
      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const a = 0.45 + 0.55 * Math.sin(now * 0.0012 * (0.6 + s.z) + s.t) ** 2;
        ctx.globalAlpha = a * s.z;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(s.x + px * 18 * s.z, s.y + py * 12 * s.z, s.r * s.z + 0.2, 0, 6.283);
        ctx.fill();
      }
      if (!shoot && now > nextShoot) {
        shoot = { x: Math.random() * w * 0.7, y: Math.random() * h * 0.35, vx: 9 + Math.random() * 5, vy: 3 + Math.random() * 2, life: 1 };
        nextShoot = now + 5000 + Math.random() * 6000;
      }
      if (shoot) {
        const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 9, shoot.y - shoot.vy * 9);
        g.addColorStop(0, `rgba(255,255,255,${shoot.life})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(shoot.x, shoot.y); ctx.lineTo(shoot.x - shoot.vx * 9, shoot.y - shoot.vy * 9); ctx.stroke();
        shoot.x += shoot.vx; shoot.y += shoot.vy; shoot.life -= 0.018;
        if (shoot.life <= 0 || shoot.x > w + 50) shoot = null;
      }
      raf = requestAnimationFrame(draw);
    };

    const sync = () => {
      const should = visible && !document.hidden;
      if (should && !running) { running = true; raf = requestAnimationFrame(draw); }
      else if (!should && running) { running = false; cancelAnimationFrame(raf); raf = 0; }
    };
    const onMove = (e: PointerEvent) => { tx = e.clientX / window.innerWidth - 0.5; ty = e.clientY / window.innerHeight - 0.5; };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); });
    const ro = new ResizeObserver(resize);

    const start = () => {
      resize();
      canvas.classList.add("is-on");
      io.observe(host); ro.observe(host);
      document.addEventListener("visibilitychange", sync);
      window.addEventListener("pointermove", onMove, { passive: true });
    };
    const hasIdle = "requestIdleCallback" in window;
    const id = hasIdle ? window.requestIdleCallback(start, { timeout: 2000 }) : window.setTimeout(start, 900);

    return () => {
      if (hasIdle) window.cancelIdleCallback(id); else window.clearTimeout(id);
      running = false; cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onMove);
    };
  }, [canvasRef, hostRef]);
}

/** The portal leans toward a fine pointer — one rAF per frame at most. */
function useTilt(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(pointer: fine)").matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const x = e.clientX / window.innerWidth - 0.5;
        const y = e.clientY / window.innerHeight - 0.5;
        el.style.setProperty("--ry", `${(x * 16).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${(-y * 12).toFixed(2)}deg`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(frame); };
  }, [ref]);
}

export function HeroSky({ children }: { children: React.ReactNode }) {
  const [sky, setSky] = useState<SkyId>("space");
  const hostRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  useStarfield(canvasRef, hostRef);
  useTilt(tiltRef);

  /* Restore the saved sky (shared with the admin console's Appearance tab). */
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SKY_STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (isValidSky(saved)) setSky(saved);
    } catch {}
    const onSky = (e: Event) => { const id = (e as CustomEvent<string>).detail; if (isValidSky(id)) setSky(id); };
    const onStorage = (e: StorageEvent) => { if (e.key === SKY_STORAGE_KEY && isValidSky(e.newValue)) setSky(e.newValue); };
    window.addEventListener(SKY_EVENT, onSky);
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener(SKY_EVENT, onSky); window.removeEventListener("storage", onStorage); };
  }, []);

  const current = SKIES.find((s) => s.id === sky) ?? SKIES[0];

  return (
    <section
      ref={hostRef}
      className="hx"
      data-sky={sky}
      aria-labelledby="hero-title"
      style={{ "--glow": GLOW[sky] } as React.CSSProperties}
    >
      <div className="hx-bg" aria-hidden="true">
        <SkyPicture key={sky} sky={sky} priority={sky === "space"} />
      </div>
      <canvas ref={canvasRef} className="hx-stars" aria-hidden="true" />
      <div className="hx-veil" aria-hidden="true" />

      <div className="wrap hx-grid">
        <div className="hx-copy">{children}</div>

        <div className="hx-portal" aria-hidden="true">
          <div ref={tiltRef} className="hx-tilt">
            <div className="hx-halo" />
            <div className="hx-disk hx-disk--back" />
            <div className="hx-orbit hx-orbit--a"><span className="hx-moon" style={{ backgroundImage: `url(${current.planet})` }} /></div>
            <div className="hx-orbit hx-orbit--b"><span className="hx-moon hx-moon--sm" /></div>
            <div className="hx-avatar">
              <Image src="/images/ahmad-raza.webp" alt="" width={400} height={400} sizes="(max-width: 820px) 180px, 280px" loading="eager" />
            </div>
            <div className="hx-disk hx-disk--front" />
          </div>
        </div>
      </div>

      <div className="wrap hx-sky">
        <span className="hx-sky-label">{current.label}</span>
        <ul className="hx-planets" aria-label="Change the sky">
          {SKIES.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                aria-pressed={s.id === sky}
                aria-label={`${s.label} sky`}
                title={s.label}
                onClick={() => { setSky(s.id); setSkyTheme(s.id); }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.planet} alt="" width={28} height={28} loading="lazy" decoding="async" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
