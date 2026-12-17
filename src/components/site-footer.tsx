import Link from "next/link";
import { VisitorCounter } from "./visitor-counter";
import { site } from "@/data/site";
import { Satellite } from "./space-bits";

/*
 * The last scene: deep space (dusk lavender in light mode). A moon rises over
 * a planet's curved horizon, snow settles on it, and a tiny pixel satellite
 * tows the "afternote - nothing here" banner across the sky.
 *
 * Cost: everything is static paint except a few compositor-only animations
 * (the moon surface turns at 6 steps a second, the satellite flies, a few
 * stars twinkle), and those only run while the footer is on screen
 * ([data-run], set by the eggs chunk's IntersectionObserver). No canvas, no
 * WebGL, no backdrop-filter, no per-frame JS. The moon is one 21 KB webp.
 * The banner lettering is public/fx/banner.svg used as a CSS mask.
 */

const TWINKLES = [
  [8, 14], [17, 38], [26, 9], [33, 52], [44, 21], [52, 6], [61, 33], [69, 12], [77, 44], [86, 24], [93, 8], [12, 60], [72, 58],
];

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-foot" data-scene="">
      <div className="fs-sky" aria-hidden="true">
        <div className="fs-stars fs-stars-a" data-par="6" />
        <div className="fs-stars fs-stars-b" data-par="14" />
        <div className="fs-twinkles" data-par="10">
          {TWINKLES.map(([x, y], i) => (
            <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 0.73) % 4}s` }} />
          ))}
        </div>
        <div className="fs-nebula" />
      </div>

      <div className="col foot-content">
        <p className="foot-kicker" aria-hidden="true">end of transmission</p>
        <p className="foot-big">Let&apos;s build something <em>unreal</em>.</p>
        <div className="foot-cta">
          <Link href="/contact" className="btn btn-solid" data-quip="go on. i don't bite.">Say hello</Link>
          <Link href="/work" className="btn">See work</Link>
        </div>

        <div className="foot foot-main">
          <span>
            <span className="egg-hint" tabIndex={0} data-egg="since forever, basically.">©&nbsp;{year}</span> Ahmad Raza — known as MrReal · Team RealHackers
          </span>
          <VisitorCounter />
        </div>
        <nav className="foot foot-profiles" aria-label="Ahmad Raza (MrReal) profiles">
          {site.socials.filter((s) => s.href.startsWith("http")).map((s, i) => (
            <span key={s.href}>{i ? " · " : ""}<a href={s.href} target="_blank" rel="me noopener noreferrer">{s.label}</a></span>
          ))}
        </nav>
      </div>

      <div className="fs-stage">
        {/* the satellite and its banner fly in front of the moon, from right to left */}
        <div className="fs-flight" aria-hidden="true">
          <div className="fs-arc">
            <Satellite />
            <span className="fs-rope" />
            <span className="fs-banner"><span className="fs-banner-ink" /></span>
          </div>
        </div>

        <div className="fs-moon-wrap" data-rv="" data-in="">
          <span className="fs-halo" aria-hidden="true" />
          <div className="foot-moon" role="button" tabIndex={0} aria-label="The moon. Go on, poke it." data-world="moon">
            <span className="fs-surface" aria-hidden="true">
              <img className="fs-tex fs-tex-moon" src="/fx/space/moon.webp" alt="" width={640} height={640} loading="lazy" decoding="async" />
              <img className="fs-tex fs-tex-earth" data-src="/fx/space/earth.webp" alt="" width={640} height={640} decoding="async" />
            </span>
            <span className="fs-light" aria-hidden="true" />
            <span className="fs-crack" aria-hidden="true" />
          </div>
          <span className="fs-astro" aria-hidden="true">
            <svg viewBox="0 0 9 11" shapeRendering="crispEdges" focusable="false">
              <rect className="a-suit" x="2" y="0" width="5" height="5" />
              <rect className="a-visor" x="3" y="1" width="3" height="2" />
              <rect className="a-suit" x="2" y="5" width="5" height="4" />
              <rect className="a-suit" x="2" y="9" width="2" height="2" /><rect className="a-suit" x="5" y="9" width="2" height="2" />
              <rect className="a-suit" x="0" y="5" width="2" height="2" />
              <g className="a-arm"><rect className="a-suit" x="7" y="3" width="2" height="3" /></g>
              <rect className="a-pack" x="3" y="6" width="3" height="1" />
            </svg>
          </span>
        </div>

        <button type="button" className="fs-shoot" tabIndex={-1} aria-label="A shooting star. Make a wish." />
        <div className="fs-horizon" aria-hidden="true" />

        <div className="col foot-end">
          <span data-localtime="">Made with chai &amp; snow in {site.location.split(",")[0]}.</span>
          <span className="foot-links">
            <a href="https://commons.wikimedia.org/wiki/Commons:Work_With_Sounds" target="_blank" rel="noopener noreferrer" title="Projector sound: Work With Sounds (CC BY 4.0). Other sounds: Kenney (CC0).">Sound credits</a>
            <a href="#main" className="foot-top">Sled back up <span aria-hidden="true">↑</span></a>
          </span>
        </div>
      </div>
      <span className="visually-hidden">Afternote: nothing here.</span>
    </footer>
  );
}
