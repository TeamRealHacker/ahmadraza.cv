"use client";

import { useEffect } from "react";

/**
 * Custom cursor, two layers:
 *  1. The pointer itself is a CSS cursor (globals.css, --cur / --cur-pointer):
 *     an ink arrow that turns indigo over anything clickable. CSS cursors are
 *     drawn by the OS, so they never lag a frame behind the mouse.
 *  2. This component adds the flourish: a soft indigo halo that trails the
 *     pointer and swells over links, and a little label that types itself out
 *     over anything with [data-tip]. One rAF loop writes transforms only and
 *     stops once settled. Mouse/trackpad only; nothing on touch; the halo is
 *     skipped for prefers-reduced-motion. Hidden in draw mode (the brush tip
 *     is the cursor there) and over text fields (native caret cursor).
 */
const INTERACTIVE = "a[href], button:not(:disabled), [role='button'], summary, label[for], select, input[type='checkbox'], input[type='radio'], input[type='range']";
const FIELD = "input:not([type='checkbox']):not([type='radio']):not([type='range']):not([type='button']):not([type='submit']), textarea, [contenteditable='true']";

export function Cursor() {
  useEffect(() => {
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    if (!fine.matches) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;

    const halo = reduce ? null : document.createElement("div");
    if (halo) { halo.className = "cur-halo"; halo.setAttribute("aria-hidden", "true"); document.body.appendChild(halo); }
    const tip = document.createElement("div");
    tip.className = "cur-tip";
    tip.setAttribute("aria-hidden", "true");
    document.body.appendChild(tip);

    let mx = -100, my = -100, hx = -100, hy = -100, tx = -100, ty = -100, gx = 0, gy = 0;
    let raf = 0, visible = false, hot = false, pressed = false;
    let tipEl: Element | null = null, typeT = 0;

    const frame = () => {
      raf = 0;
      if (halo) {
        hx += (mx - hx) * 0.3; hy += (my - hy) * 0.3;
        const s = pressed ? 0.78 : hot ? 1.55 : 1;
        halo.style.transform = `translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0) scale(${s})`;
      }
      if (tipEl) {
        const w = tip.offsetWidth, h = tip.offsetHeight;
        gx = Math.min(mx + 18, innerWidth - w - 10); gy = Math.min(my + 22, innerHeight - h - 10);
        if (reduce) { tx = gx; ty = gy; } else { tx += (gx - tx) * 0.35; ty += (gy - ty) * 0.35; }
        tip.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      }
      const moving = (halo && Math.abs(mx - hx) + Math.abs(my - hy) > 0.2) || (tipEl && !reduce && Math.abs(gx - tx) + Math.abs(gy - ty) > 0.4);
      if (moving) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const typeOut = (s: string) => {
      window.clearInterval(typeT);
      if (reduce) { tip.textContent = s; return; }
      let i = 0;
      tip.textContent = "";
      tip.classList.add("is-typing");
      typeT = window.setInterval(() => {
        tip.textContent = s.slice(0, ++i);
        kick();
        if (i >= s.length) { window.clearInterval(typeT); tip.classList.remove("is-typing"); }
      }, 28);
    };
    const hideTip = () => { tipEl = null; window.clearInterval(typeT); tip.classList.remove("is-on", "is-typing"); };

    const setVisible = (v: boolean) => {
      if (v === visible) return;
      visible = v;
      halo?.classList.toggle("is-on", v);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") { setVisible(false); hideTip(); return; }
      mx = e.clientX; my = e.clientY;
      if (!visible) { hx = mx; hy = my; }
      const drawing = root.hasAttribute("data-drawing");
      setVisible(!drawing);
      kick();
    };
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const t = e.target as Element | null;
      if (!t || !t.closest) return;
      const field = t.closest(FIELD);
      halo?.classList.toggle("is-field", Boolean(field));
      hot = Boolean(t.closest(INTERACTIVE)) && !field;
      halo?.classList.toggle("is-hot", hot);
      const el = t.closest("[data-tip]");
      if (el === tipEl) return;
      if (!el || root.hasAttribute("data-drawing")) { hideTip(); return; }
      const fresh = !tipEl;
      tipEl = el;
      typeOut(el.getAttribute("data-tip") || "");
      if (fresh) { tx = mx + 18; ty = my + 22; }
      tip.classList.add("is-on");
      kick();
    };
    const onDown = () => { pressed = true; kick(); };
    const onUp = () => { pressed = false; kick(); };
    const onLeave = () => { setVisible(false); hideTip(); };
    const onScroll = () => { if (tipEl && !tipEl.matches(":hover")) hideTip(); };

    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    addEventListener("pointerdown", onDown, { passive: true });
    addEventListener("pointerup", onUp, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    addEventListener("blur", onLeave);
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf); window.clearInterval(typeT);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", onUp);
      root.removeEventListener("pointerleave", onLeave);
      removeEventListener("blur", onLeave);
      removeEventListener("scroll", onScroll);
      halo?.remove(); tip.remove();
    };
  }, []);
  return null;
}
