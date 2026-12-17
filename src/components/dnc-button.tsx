"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { play } from "@/lib/sound";

/**
 * The big red button. A physical emergency button (metal plate, hazard ring,
 * a red dome that really goes down, a flip-up acrylic safety cover) framed in
 * ASCII. It shows up in ONE of a few spots per visit: every page lists some
 * <DncSlot>s and a single random pick, made once per page load, decides which
 * one renders. All slots sit below the fold, so the late mount shifts nothing
 * on screen. Nothing renders on the server.
 *
 * Motion is transforms only; reduced motion keeps the press but drops the swing.
 */
const PICK = typeof window === "undefined" ? 0 : Math.random();
const LABELS = ["DO NOT PRESS", "SERIOUSLY. DON'T.", "NOT A BUTTON", "NOTHING HAPPENS", "DON'T. JUST DON'T."];
const LABEL = LABELS[Math.floor(PICK * 997) % LABELS.length];

export function DncSlot({ slot, of }: { slot: number; of: number }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only random placement
    setOn(Math.floor(PICK * of) === slot);
  }, [slot, of]);
  return on ? <DncButton /> : null;
}

export function DncButton() {
  const router = useRouter();
  const host = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const el = host.current;
    const wasOpen = el?.hasAttribute("data-open");
    el?.setAttribute("data-open", "");
    router.prefetch("/do-not-click");
    /* lid first (if it was shut), then the press, then off we go */
    later(() => { el?.setAttribute("data-press", ""); play("press"); }, wasOpen ? 0 : 240);
    later(() => { el?.setAttribute("data-fired", ""); }, wasOpen ? 140 : 380);
    later(() => router.push("/do-not-click"), wasOpen ? 520 : 760);
    later(() => { busy.current = false; el?.removeAttribute("data-press"); el?.removeAttribute("data-fired"); }, 2200);
  };

  return (
    <div className="dncb" ref={host} data-dnc="">
      <pre className="dncb-ascii dncb-top" aria-hidden="true">{"+--[ !! WARNING ]-------------+"}</pre>
      <div className="dncb-body">
        <a
          href="/do-not-click"
          className="dncb-btn"
          aria-label="Do not click this button"
          onClick={go}
          onPointerEnter={() => host.current?.setAttribute("data-open", "")}
          onPointerLeave={() => { if (!busy.current) host.current?.removeAttribute("data-open"); }}
          onFocus={() => host.current?.setAttribute("data-open", "")}
          onBlur={() => { if (!busy.current) host.current?.removeAttribute("data-open"); }}
          onPointerDown={() => host.current?.setAttribute("data-press", "")}
          onPointerUp={() => { if (!busy.current) host.current?.removeAttribute("data-press"); }}
        >
          <span className="dncb-plate">
            <span className="dncb-hazard" aria-hidden="true" />
            <span className="dncb-well" aria-hidden="true">
              <span className="dncb-cap"><span className="dncb-shine" /></span>
            </span>
            <span className="dncb-screw s1" aria-hidden="true" /><span className="dncb-screw s2" aria-hidden="true" />
            <span className="dncb-screw s3" aria-hidden="true" /><span className="dncb-screw s4" aria-hidden="true" />
          </span>
          <span className="dncb-cover" aria-hidden="true"><span className="dncb-hinge" /></span>
        </a>
        <p className="dncb-label" aria-hidden="true">
          <span className="dncb-caret">&gt;</span> {LABEL}<span className="dncb-blink">_</span>
        </p>
      </div>
      <pre className="dncb-ascii dncb-bot" aria-hidden="true">{"+-------------[ v0.0.1 ]------+"}</pre>
    </div>
  );
}
