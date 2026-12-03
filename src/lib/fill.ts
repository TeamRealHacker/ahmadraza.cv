import type { CSSProperties } from "react";

/**
 * Drop-in replacement for next/image `fill`: the same absolute, full-size
 * box, but with real width/height attributes so the browser (and Lighthouse's
 * "unsized images" audit) knows the intrinsic aspect ratio before the file
 * arrives. Images ship pre-sized from /public (unoptimized on Workers), so the
 * numbers are only a ratio hint; CSS still decides the rendered size.
 */
const FILL_STYLE: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };

export function fillBox(width = 1600, height = 1000) {
  return { width, height, style: FILL_STYLE } as const;
}
