/**
 * A tiny 5×7 pixel font, rendered to an SVG once on the server. The footer
 * ticker uses it as a CSS mask, so the colour comes from the theme and the
 * moving strip is one composited layer (no text, no repaint per frame).
 */
const GLYPHS = {
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
  /* a 7×7 snowflake */
  "*": ["0001000", "0101010", "0011100", "1111111", "0011100", "0101010", "0001000"],
  ".": ["0", "0", "0", "0", "0", "0", "1"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  "-": ["000", "000", "000", "111", "000", "000", "000"],
};

/* node scripts/gen-pixel-ticker.mjs → public/fx/ticker.svg (the footer's "nothing here" ticker mask) */
import fs from "node:fs";
const svgOf = (text, gap = 1) => {
  const rects = []; let x = 0;
  for (const ch of text.toUpperCase()) {
    const g = GLYPHS[ch] ?? GLYPHS[" "];
    g.forEach((row, y) => { let run = -1; for (let i = 0; i <= row.length; i++) { const on = row[i] === "1"; if (on && run < 0) run = i; if (!on && run >= 0) { rects.push(`<rect x="${x + run}" y="${y}" width="${i - run}" height="1"/>`); run = -1; } } });
    x += g[0].length + gap;
  }
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x} 7" width="${x}" height="7" shape-rendering="crispEdges">${rects.join("")}</svg>`, w: x };
};
const { svg, w } = svgOf("nothing here * nothing here . . . * ");
fs.writeFileSync(new URL("../public/fx/ticker.svg", import.meta.url), svg);
console.log("ticker.svg width (font px):", w, "bytes:", svg.length);

/* the banner the satellite tows across the footer sky (one pass, not a loop) */
const banner = svgOf("afternote - nothing here *");
fs.writeFileSync(new URL("../public/fx/banner.svg", import.meta.url), banner.svg);
console.log("banner.svg width (font px):", banner.w);
