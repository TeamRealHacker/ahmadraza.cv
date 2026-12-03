"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { cycleSkyTheme } from "@/lib/sky";
import { toggleTheme } from "@/lib/theme";

const FIELD = "input, textarea, select, [contenteditable='true'], .draw-layer, canvas";

type Item = { label: string; hint?: string; run: () => void | Promise<void> } | "sep";

/** Custom right-click menu. Shift + right-click, fields and links keep the browser's own menu. */
export function SiteMenu() {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [toast, setToast] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onCtx = (e: MouseEvent) => {
      if (e.shiftKey) return;
      const t = e.target as Element | null;
      if (t?.closest(FIELD) || t?.closest("a[href], img, video") || window.getSelection()?.toString()) return;
      e.preventDefault();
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
