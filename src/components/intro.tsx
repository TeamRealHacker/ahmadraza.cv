/**
 * First-visit loader. Server-rendered but display:none unless the inline head
 * script set html[data-intro] (first page of a session, no reduced motion, not
 * a bot). A soft colour orb breathes for ~0.75 s, then fades over the already
 * painted page. Pure CSS, any input skips it, aria-hidden decoration only.
 */
export function Intro() {
  return (
    <div className="intro" aria-hidden="true">
      <span className="intro-orb" />
      <span className="intro-name">Ahmad Raza</span>
    </div>
  );
}
