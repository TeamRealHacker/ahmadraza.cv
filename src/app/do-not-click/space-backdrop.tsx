import { Satellite } from "@/components/space-bits";
import { PixelMoon } from "@/components/pixel-moon";
import { PixelHorizon, PixelNebula } from "@/components/pixel-horizon";

/** The rooms' backdrop, in pixels: stars, the pixel moon with its ASCII corona over a pixel planet, and (optionally) the banner flying past. */
export function SpaceBackdrop({ banner = false, moon = "rise" }: { banner?: boolean; moon?: "rise" | "big" }) {
  return (
    <div className={`pk-space pk-moon-${moon}`} aria-hidden="true">
      <div className="pk-stars" />
      <div className="pk-stars pk-stars-b" />
      <PixelNebula className="pk-nebula" />
      <div className="pk-moon">
        <PixelMoon className="pk-pix" />
      </div>
      {moon === "rise" ? <PixelHorizon className="pk-horizon" /> : null}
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
