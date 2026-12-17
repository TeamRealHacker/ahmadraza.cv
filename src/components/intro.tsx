/**
 * Signature loader. Server-rendered as an empty shell, display:none unless the
 * inline head script set html[data-intro] (any hard load of the home page, and
 * the first page of a session elsewhere; never with reduced motion, never for
 * bots). The signature itself is a static SVG mask (public/intro/sig-mask.svg, built by
 * scripts/make-intro-sig.mjs) applied only while the intro is
 * armed, so the glyph paths never ship in the HTML or the RSC payload and the
 * file is never fetched when the intro does not play. "Ahmad Raza" is written
 * letter by letter (stroke-dashoffset, then the ink fills in), a flourish
 * underlines it, and the overlay fades out at ~1.9 s. Fixed overlay (no layout
 * shift); any key, click, touch or wheel skips it.
 */
export function Intro() {
  return (
    <div className="intro" aria-hidden="true">
      <div className="intro-stack">
        <span className="sig" />
        <span className="intro-cap">ahmadraza.cv</span>
      </div>
    </div>
  );
}
