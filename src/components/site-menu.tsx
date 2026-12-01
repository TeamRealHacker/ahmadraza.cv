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

/**
 * Original mascot "Velvet": a tall pink cat in a hoodie and sneakers who stands
 * down the right edge of the page. Head at the top, hands mid-page, feet at the
 * very bottom; the limbs stretch with the page height. Pink Velvet skin only.
 */
export function VelvetPeek() {
  return (
    <div className="velvet-tall" aria-hidden="true">
      {/* head */}
      <svg className="vt-head" viewBox="0 0 200 190">
        <defs>
          <radialGradient id="vt-fur" cx="45%" cy="35%" r="70%">
            <stop offset="0" stopColor="#fcd5e8" />
            <stop offset=".55" stopColor="#f9a8d4" />
            <stop offset="1" stopColor="#ec4899" />
          </radialGradient>
        </defs>
        <path d="M44 78C36 40 46 14 56 10c12 6 30 30 36 44M156 78c8-38-2-64-12-68-12 6-30 30-36 44" fill="url(#vt-fur)" stroke="#9d174d" strokeWidth="3" strokeLinejoin="round" />
        <path d="M54 62c-2-18 2-32 6-36 6 6 14 18 18 26M146 62c2-18-2-32-6-36-6 6-14 18-18 26" fill="#fdf2f8" opacity=".75" />
        <ellipse cx="100" cy="104" rx="70" ry="62" fill="url(#vt-fur)" stroke="#9d174d" strokeWidth="3" />
        <ellipse cx="74" cy="98" rx="15" ry="17" fill="#fff" />
        <ellipse cx="126" cy="98" rx="15" ry="17" fill="#fff" />
        <circle cx="77" cy="101" r="9" fill="#1f0a16" />
        <circle cx="123" cy="101" r="9" fill="#1f0a16" />
        <circle cx="80" cy="97" r="3.2" fill="#fff" />
        <circle cx="126" cy="97" r="3.2" fill="#fff" />
        <path d="M62 78q12-8 24-2M114 76q12-6 24 2" stroke="#9d174d" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M100 124c-5-6-14-2-10 4l10 8 10-8c4-6-5-10-10-4Z" fill="#be185d" />
        <path d="M88 140q12 10 24 0" stroke="#9d174d" strokeWidth="3" strokeLinecap="round" fill="none" />
        <ellipse cx="56" cy="128" rx="10" ry="6" fill="#ec4899" opacity=".35" />
        <ellipse cx="144" cy="128" rx="10" ry="6" fill="#ec4899" opacity=".35" />
      </svg>
      {/* hoodie torso: stretches to mid-page; arms end in hands at the middle */}
      <div className="vt-body">
        <span className="vt-string vt-string-l" /><span className="vt-string vt-string-r" /><span className="vt-pocket" />
        <div className="vt-arm vt-arm-l"><svg className="vt-hand" viewBox="0 0 60 60"><path d="M12 30c-6-10 2-22 12-16 2-8 14-8 16 0 8-4 16 4 12 12 6 4 4 14-4 16-6 10-26 10-32 0-6-2-8-8-4-12Z" fill="#f9a8d4" stroke="#9d174d" strokeWidth="2.5" /></svg></div>
        <div className="vt-arm vt-arm-r"><svg className="vt-hand" viewBox="0 0 60 60"><path d="M12 30c-6-10 2-22 12-16 2-8 14-8 16 0 8-4 16 4 12 12 6 4 4 14-4 16-6 10-26 10-32 0-6-2-8-8-4-12Z" fill="#f9a8d4" stroke="#9d174d" strokeWidth="2.5" /></svg></div>
      </div>
      {/* long legs down to the bottom of the page */}
      <div className="vt-legs">
        <span className="vt-leg" /><span className="vt-leg" />
        <svg className="vt-tail" viewBox="0 0 120 220"><path d="M20 10c50 20 70 70 40 110s-30 80 30 96" stroke="#f472b6" strokeWidth="14" strokeLinecap="round" fill="none" /></svg>
      </div>
      <div className="vt-feet">
        <span className="vt-shoe vt-shoe-l"><svg viewBox="0 0 110 50"><path d="M8 40c0-16 14-28 34-28h12c22 0 50 8 50 22v6c0 4-4 6-8 6H14c-4 0-6-2-6-6Z" fill="#18181b" /><path d="M8 38h96v4c0 4-4 6-8 6H14c-4 0-6-2-6-6Z" fill="#fafafa" /></svg></span>
        <span className="vt-shoe"><svg viewBox="0 0 110 50"><path d="M8 40c0-16 14-28 34-28h12c22 0 50 8 50 22v6c0 4-4 6-8 6H14c-4 0-6-2-6-6Z" fill="#18181b" /><path d="M8 38h96v4c0 4-4 6-8 6H14c-4 0-6-2-6-6Z" fill="#fafafa" /></svg></span>
      </div>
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
