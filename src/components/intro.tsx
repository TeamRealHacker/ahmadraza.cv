import type { CSSProperties } from "react";
import { SIGNATURE } from "@/data/signature";

/**
 * Signature loader. Server-rendered but display:none unless the inline head
 * script set html[data-intro] (any hard load of the home page, and the first
 * page of a session elsewhere; never with reduced motion, never for bots).
 * "Ahmad Raza" is written letter by letter like a pen (stroke-dashoffset on
 * the glyph outlines, then the ink fills in), a flourish underlines it, and
 * the overlay fades out at ~1.9 s. Fixed overlay (no layout shift); any key,
 * click, touch or wheel skips it.
 */
export function Intro() {
  const n = SIGNATURE.glyphs.length;
  return (
    <div className="intro" aria-hidden="true">
      <div className="intro-stack">
        <svg className="sig" viewBox={`0 0 ${SIGNATURE.width} ${SIGNATURE.height}`} width={SIGNATURE.width} height={SIGNATURE.height}>
          {SIGNATURE.glyphs.map((d, i) => (
            <path key={i} d={d} pathLength={1} className="sig-g" style={{ "--i": i, "--n": n } as CSSProperties} />
          ))}
          <path d={SIGNATURE.flourish} pathLength={1} className="sig-f" />
        </svg>
        <span className="intro-cap">ahmadraza.cv</span>
      </div>
    </div>
  );
}
