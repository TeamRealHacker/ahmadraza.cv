"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const MS = 10000;
const LINES = [
  "bypassing common sense…",
  "warming up the regret engine…",
  "asking the snowman for permission…",
  "reticulating snowflakes…",
  "downloading more RAM…",
  "compiling your bad decision…",
  "consulting the void…",
  "loading nothing (it's heavier than it looks)…",
  "almost there. probably.",
  "99%. the hardest 1%.",
];

/** Fake progress that stalls in the funny places: fast start, a hang at 99. */
function curve(t: number) {
  if (t < 0.55) return (t / 0.55) * 0.72;
  if (t < 0.7) return 0.72 + ((t - 0.55) / 0.15) * 0.02;   /* a suspicious stall */
  if (t < 0.85) return 0.74 + ((t - 0.7) / 0.15) * 0.25;
  if (t < 0.98) return 0.99;                                /* the classic */
  return 1;
}
const BAR = 24;

export function PrankLoader() {
  const [p, setP] = useState(0);
  const [done, setDone] = useState(false);
  const next = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  useEffect(() => {
    document.documentElement.setAttribute("data-prank", "");
    router.prefetch("/do-not-click/nothing-here");
    const t0 = performance.now();
    /* ten updates a second is plenty for a text bar; no rAF loop */
    const id = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - t0) / MS);
      setP(curve(t));
      if (t >= 1) { window.clearInterval(id); setDone(true); }
    }, 100);
    return () => { window.clearInterval(id); document.documentElement.removeAttribute("data-prank"); };
  }, [router]);

  useEffect(() => { if (done) next.current?.focus(); }, [done]);

  const pct = Math.round(p * 100);
  const fill = Math.round(p * BAR);
  const line = LINES[Math.min(LINES.length - 1, Math.floor(p * (LINES.length - 1) + (p >= 0.99 ? 1 : 0)))];

  return (
    <div className="prank-box" role="status" aria-live="polite" aria-busy={!done}>
      <div className="pk-term-bar" aria-hidden="true"><i /><i /><i /><span>do_not_click.exe</span></div>
      <p className="prank-kick">you clicked it.</p>
      <h1 className="prank-title">Preparing something <em>very</em> important</h1>
      <pre className="prank-bar" aria-hidden="true">
        [{"█".repeat(fill)}{"░".repeat(BAR - fill)}] {String(pct).padStart(3, " ")}%
      </pre>
      <div className="prank-track" aria-hidden="true"><span style={{ transform: `scaleX(${p})` }} /></div>
      <p className="prank-line">{done ? "done. it's ready. are you?" : line}</p>
      <span className="visually-hidden">{done ? "Loading finished." : `Loading, ${pct} percent.`}</span>
      <div className="prank-actions">
        {done ? (
          <button ref={next} type="button" className="btn btn-solid prank-next" onClick={() => router.push("/do-not-click/nothing-here")}>
            Next <span className="arrow" aria-hidden="true">→</span>
          </button>
        ) : (
          <Link href="/" className="prank-chicken">chicken out (go home)</Link>
        )}
      </div>
    </div>
  );
}
