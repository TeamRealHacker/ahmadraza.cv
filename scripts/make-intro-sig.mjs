// Bakes the intro signature into one static SVG mask with its own CSS animation,
// so the ~10 KB of glyph paths never ship in the HTML or the RSC payload. Run: node scripts/make-intro-sig.mjs
import fs from "node:fs";
const src = fs.readFileSync(new URL("../src/data/signature.ts", import.meta.url), "utf8").replace(/^[\s\S]*?export const SIGNATURE = /, "(").replace(/\s*as const\s*;?\s*$/, ")");
const S = eval(src);
const n = S.glyphs.length;
/* one file, black ink: it is used as a CSS mask over var(--fg), so it follows the theme and is never an LCP candidate */
for (const [name, ink] of [["mask", "#000"]]) {
  const paths = S.glyphs.map((d, i) => `<path d="${d}" pathLength="1" class="g" style="--t:${(0.08 + i * 0.085).toFixed(3)}s"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S.width} ${S.height}" width="${S.width}" height="${S.height}"><style>
.g{fill:${ink};fill-opacity:0;stroke:${ink};stroke-width:1.1;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:1 1;stroke-dashoffset:1;animation:d .5s cubic-bezier(.55,.1,.35,1) var(--t) forwards,i .38s ease-out calc(var(--t) + .3s) forwards}
.f{fill:none;stroke:${ink};stroke-width:1.6;stroke-linecap:round;opacity:.85;stroke-dasharray:1 1;stroke-dashoffset:1;animation:d .5s cubic-bezier(.6,0,.25,1) .9s forwards}
@keyframes d{to{stroke-dashoffset:0}}@keyframes i{to{fill-opacity:1;stroke-width:.2}}
</style>${paths}<path d="${S.flourish}" pathLength="1" class="f"/></svg>`;
  fs.writeFileSync(new URL(`../public/intro/sig-${name}.svg`, import.meta.url), svg);
  console.log(name, svg.length, n);
}
