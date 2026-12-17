import { Satellite } from "@/components/space-bits";

/** The rooms' backdrop: stars, a big moon over a planet's horizon, and (optionally) the banner flying past. Static paint + compositor animations. */
export function SpaceBackdrop({ banner = false, moon = "rise" }: { banner?: boolean; moon?: "rise" | "big" }) {
  return (
    <div className={`pk-space pk-moon-${moon}`} aria-hidden="true">
      <div className="pk-stars" />
      <div className="pk-stars pk-stars-b" />
      <div className="pk-nebula" />
      <div className="pk-moon">
        <img src="/fx/space/moon.webp" alt="" width={640} height={640} decoding="async" fetchPriority="low" />
        <span className="pk-moon-light" />
      </div>
      <div className="pk-horizon" />
      {banner ? (
        <div className="pk-flight">
          <div className="fs-arc">
            <Satellite />
            <span className="fs-rope" />
            <span className="fs-banner"><span className="fs-banner-ink" /></span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
