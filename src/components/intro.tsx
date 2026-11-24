import { BrandMark } from "./brand-mark";

/**
 * Branded loader. Server-rendered but display:none unless the inline head
 * script set html[data-intro] (any hard load of the home page, and the first
 * page of a session elsewhere; never with reduced motion, never for bots).
 * Crown mark over a breathing colour glow, name, and a short progress line;
 * ~1.2 s total, fixed overlay (no layout shift), any input skips it.
 */
export function Intro() {
  return (
    <div className="intro" aria-hidden="true">
      <div className="intro-stack">
        <span className="intro-glow" />
        <BrandMark className="intro-mark" />
        <span className="intro-name">Ahmad Raza</span>
        <span className="intro-bar"><span /></span>
      </div>
    </div>
  );
}
