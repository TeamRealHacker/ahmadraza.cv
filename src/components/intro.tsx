/**
 * First-visit intro. Server-rendered but hidden (display: none) unless the
 * inline head script set html[data-intro] — first page of a session, no
 * reduced motion. Pure CSS: the name rises letter by letter while a hairline
 * draws across, then the panel wipes up over the already-painted page.
 * ~1s total, any input skips it. aria-hidden: it is decoration only.
 */
export function Intro() {
  const first = "Ahmad";
  const last = "Raza";
  let i = 0;
  const char = (c: string) => {
    const delay = 40 + i++ * 28;
    return (
      <span key={`${c}-${i}`} style={{ animationDelay: `${delay}ms` }}>
        {c}
      </span>
    );
  };
  return (
    <div className="intro" aria-hidden="true">
      <span className="intro-ring" />
      <div className="intro-inner" style={{ position: "relative", paddingBottom: 14 }}>
        <div className="intro-name">
          {first.split("").map(char)}
          {char(" ")}
          <em style={{ display: "contents" }}>{last.split("").map(char)}</em>
        </div>
        <span className="intro-line" />
      </div>
      <div className="intro-meta">
        <span>MrReal · Team RealHackers</span>
        <span>Faisalabad, Punjab</span>
      </div>
    </div>
  );
}
