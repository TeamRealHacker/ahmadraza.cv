# Changelog

## v2 "Rift" — 2026-12-03 (branch `v2-rift`, from `hark-minimal`)

### Added
- **Rift page transition**: canvas blocks sweep in from the click point, the destination's
  name types in the middle, the blocks dissolve once the new route has rendered (~600–700 ms).
  Original synthesised sound `public/sounds/rift.mp3` (`scripts/gen-rift-sound.mjs`).
  Skipped for reduced motion, modified clicks, external/hash links and hidden rooms.
  See `docs/RIFT-TRANSITION.md`.
- **Typing headings**: CSS-only type-in with an accent caret for section headings and page
  titles; real text stays in the HTML, `aria-label` for screen readers. See `docs/TYPING.md`.
- **Glass dock previews**: hovering a dock item shows a mini "window" of that page's content.
  See `docs/DOCK-PREVIEWS.md`.
- `docs/PERFORMANCE-SECURITY.md`: before/after Lighthouse numbers, headers, contact guard.

### Changed
- GitHub contribution calendar drawn on `<canvas>` (`gh-heat.tsx`) instead of ~800 SVG nodes.
- Page `h1` and the route fade no longer start at opacity 0 on first load (LCP); they animate
  only on client navigations. Avatar pops in with transform only.
- Rift and dock previews load as separate dynamic chunks; preview chunk warmed on dock hover.
- Home reels and JSON-LD trimmed to what is rendered; `fillBox()` gives images real
  dimensions instead of `fill`.
- robots.txt no longer lists the hidden rooms (they send `X-Robots-Tag: noindex` instead).

### Security
- New headers: Content-Security-Policy, HSTS, Cross-Origin-Opener-Policy, stricter
  Permissions-Policy; `X-Robots-Tag: noindex` on `/admin`, `/vault`, `/space`, `/api/*`.
- Contact API: same-origin + JSON-only + 16 KB cap, zod validation, honeypot and minimum fill
  time, optional Turnstile, D1-backed rate limit (3 / 10 min per IP, 30 / 10 min overall).

### Performance (Lighthouse, local prod build, median)
- `/` mobile 69 → 80 (LCP 4.9 s → 3.6 s), desktop 97 → 98–99.
- `/work` mobile 75 → 82 (LCP 4.4 s → 3.6 s), desktop 98 → 97–98.
- Accessibility, best practices and SEO stay at 100 everywhere.
