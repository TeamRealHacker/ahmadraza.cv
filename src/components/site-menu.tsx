"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { cycleSkyTheme } from "@/lib/sky";
import { toggleTheme } from "@/lib/theme";

export const SKIN_KEY = "ar_skin";

export function setSkin(on: boolean) {
  document.documentElement.classList.toggle("skin-velvet", on);
  try { localStorage.setItem(SKIN_KEY, on ? "velvet" : "default"); } catch {}
}

/** Original mascot "Velvet": a round pink cat peeking over the top edge, face softly blurred. */
export function VelvetPeek() {
  return (
    <div className="velvet-peek" aria-hidden="true">
      <svg viewBox="0 0 220 120" width="220" height="120">
        <defs>
          <radialGradient id="vp-head" cx="50%" cy="40%" r="60%">
            <stop offset="0" stopColor="#fbcfe8" />
            <stop offset="1" stopColor="#ec4899" />
          </radialGradient>
        </defs>
        <path d="M52 70 46 18l40 26M168 70l6-52-40 26" fill="#f472b6" />
        <path d="M58 58 55 32l20 14M162 58l3-26-20 14" fill="#fdf2f8" opacity=".7" />
        <ellipse cx="110" cy="108" rx="78" ry="70" fill="url(#vp-head)" />
        <circle cx="84" cy="96" r="13" fill="#1f0a16" />
        <circle cx="136" cy="96" r="13" fill="#1f0a16" />
        <circle cx="89" cy="91" r="4.5" fill="#fff" />
        <circle cx="141" cy="91" r="4.5" fill="#fff" />
        <path d="M110 116c-4-4-10-1-7 3l7 6 7-6c3-4-3-7-7-3Z" fill="#be185d" />
        <path d="M34 0h152v8H34z" fill="none" />
      </svg>
      <span className="velvet-paw velvet-paw-l" />
      <span className="velvet-paw velvet-paw-r" />
    </div>
  );
}

const FIELD = "input, textarea, select, [contenteditable='true'], .draw-layer, canvas";

type Item = { label: string; hint?: string; run: () => void | Promise<void> } | "sep";

/** Custom right-click menu. Shift + right-click, fields and links keep the browser's own menu. */
export function SiteMenu() {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [velvet, setVelvet] = useState(false);
  const [toast, setToast] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onCtx = (e: MouseEvent) => {
      if (e.shiftKey) return;
      const t = e.target as Element | null;
      if (t?.closest(FIELD) || t?.closest("a[href], img, video") || window.getSelection()?.toString()) return;
      e.preventDefault();
      setVelvet(document.documentElement.classList.contains("skin-velvet"));
      const w = 236, h = 330;
      setPos({ x: Math.min(e.clientX, innerWidth - w - 8), y: Math.min(e.clientY, innerHeight - h - 8) });
    };
    const close = (e: Event) => { if (!(e.target instanceof Node && ref.current?.contains(e.target))) setPos(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPos(null); };
    addEventListener("contextmenu", onCtx);
    addEventListener("pointerdown", close, true);
    addEventListener("scroll", () => setPos(null), { passive: true });
    addEventListener("keydown", esc);
    return () => {
      removeEventListener("contextmenu", onCtx);
      removeEventListener("pointerdown", close, true);
      removeEventListener("keydown", esc);
    };
  }, []);

  useEffect(() => { if (pos) ref.current?.querySelector<HTMLButtonElement>("button")?.focus(); }, [pos]);

  const flash = (m: string) => { setToast(m); window.setTimeout(() => setToast(""), 1600); };
  const copy = async (text: string, msg: string) => { try { await navigator.clipboard.writeText(text); flash(msg); } catch { flash("Couldn't copy"); } };

  const items: Item[] = [
    { label: "Back", hint: "Alt ←", run: () => history.back() },
    { label: "Reload", hint: "R", run: () => location.reload() },
    "sep",
    { label: "Copy page link", run: () => copy(location.href, "Link copied") },
    { label: "Copy email", run: () => copy(site.email, "Email copied") },
    "sep",
    { label: velvet ? "Pink Velvet: on ✓" : "Pink Velvet theme ✦", run: () => { setSkin(!velvet); flash(velvet ? "Classic theme" : "Pink Velvet on"); } },
    { label: "Light / dark", run: () => toggleTheme() },
    { label: "Next sky", run: () => { cycleSkyTheme(); } },
    "sep",
    { label: "Back to top", run: () => scrollTo({ top: 0, behavior: "smooth" }) },
  ];

  return (
    <>
      {pos ? (
        <div ref={ref} className="site-menu" role="menu" style={{ left: pos.x, top: pos.y }}>
          {items.map((it, i) =>
            it === "sep" ? <div key={i} className="site-menu-sep" role="separator" /> : (
              <button key={i} type="button" role="menuitem" className="site-menu-item" onClick={() => { setPos(null); void it.run(); }}>
                <span>{it.label}</span>{it.hint ? <kbd>{it.hint}</kbd> : null}
              </button>
            ))}
          <p className="site-menu-foot">Shift + right-click for the browser menu</p>
        </div>
      ) : null}
      {toast ? <div className="site-menu-toast" role="status">{toast}</div> : null}
    </>
  );
}
