import Link from "next/link";
import { VisitorCounter } from "./visitor-counter";
import { site } from "@/data/site";
/* The ticker's pixel lettering is public/fx/ticker.svg (scripts/gen-pixel-ticker.mjs),
   used as a CSS mask so it takes the theme colour; one run is 190 font px = 570 css px. */

const ASCII = [
  "+--------------------------------+",
  "|  >>>  DO NOT CLICK HERE!  <<<  |",
  "+--------------------------------+",
].join("\n");

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-foot">
      <div className="col">
        <div className="ticker" data-ticker="">
          <span className="ticker-tag" aria-hidden="true">afternote</span>
          <div className="ticker-win" aria-hidden="true"><div className="ticker-track" /></div>
          <span className="visually-hidden">Afternote: nothing here.</span>
        </div>

        <div className="dnc-wrap">
          <Link href="/do-not-click" className="dnc-ascii" prefetch={false} aria-label="Do not click here!">
            <pre aria-hidden="true">{ASCII}</pre>
          </Link>
          <p className="dnc-note" aria-hidden="true">seriously. don&apos;t.</p>
        </div>

        <div className="foot foot-main">
          <span>
            <span className="egg-hint" tabIndex={0} data-egg="since forever, basically.">©&nbsp;{year}</span> Ahmad Raza — known as MrReal · Team RealHackers
          </span>
          <VisitorCounter />
          <span>
            <Link href="/work">Work</Link> · <Link href="/contact">Contact</Link> ·{" "}
            <a href="https://commons.wikimedia.org/wiki/Commons:Work_With_Sounds" target="_blank" rel="noopener noreferrer" title="Projector sound: Work With Sounds (CC BY 4.0). Other sounds: Kenney (CC0).">Sound credits</a>
          </span>
        </div>
        <nav className="foot foot-profiles" aria-label="Ahmad Raza (MrReal) profiles">
          {site.socials.filter((s) => s.href.startsWith("http")).map((s, i) => (
            <span key={s.href}>{i ? " · " : ""}<a href={s.href} target="_blank" rel="me noopener noreferrer">{s.label}</a></span>
          ))}
        </nav>
        <div className="foot foot-end">
          <span data-localtime="">Made with chai &amp; snow in {site.location.split(",")[0]}.</span>
          <a href="#main" className="foot-top">Sled back up <span aria-hidden="true">↑</span></a>
        </div>
      </div>
      <Link href="/do-not-click" className="dnc-corner" prefetch={false}>do not click</Link>
    </footer>
  );
}
