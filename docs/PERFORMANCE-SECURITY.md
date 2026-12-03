# Performance & security (v2-rift)

What changed on the `v2-rift` branch to keep the site fast with the new motion (Rift
transition, typing headings, glass dock previews) and to harden the public surface.
Nothing here needs a new secret, binding or DNS change.

## Lighthouse, before → after

Local production build (`next build && next start -p 3100`), Lighthouse 13 / Chrome 156
headless, default mobile (simulated slow 4G + 4× CPU) and `--preset=desktop`.
**Before** = `hark-minimal` (one run each). **After** = this branch, median of 3 mobile runs and
2 desktop runs. Scores are performance / accessibility / best practices / SEO.

| Page | Before | After (median) | LCP | TBT | DOM nodes |
| --- | --- | --- | --- | --- | --- |
| `/` mobile | 69 / 100 / 100 / 100 | **80** / 100 / 100 / 100 (runs 63, 81, 80) | 4.9 s → **3.6 s** | 424 → 491 ms | 1659 → **898** |
| `/` desktop | 97 / 100 / 100 / 100 | **98–99** / 100 / 100 / 100 (runs 98, 99) | 1.1 s → **0.8 s** | 5 → 7 ms | 1659 → 898 |
| `/work` mobile | 75 / 100 / 100 / 100 | **82** / 100 / 100 / 100 (runs 52, 82, 82) | 4.4 s → **3.6 s** | 321 → 289 ms | 506 → 520 |
| `/work` desktop | 98 / 100 / 100 / 100 | 97–98 / 100 / 100 / 100 (runs 97, 98) | 1.0 s → 0.9 s | 45 → 9 ms | 506 → 520 |

The first run of each batch on the sandbox consistently showed a TBT spike (cold server and
Chrome), which is why medians are reported. Raw reports: `arcv-v2/before/`, `arcv-v2/after/`
(audit workspace, not in the repo); `arcv-v2/after-r0/` holds the two mobile runs taken before
the LCP fix below (62 and 71, LCP 5.7–6.1 s).

## Performance changes

### LCP: nothing above the fold starts invisible on first load
Chrome does not count an element painted at `opacity: 0` as an LCP candidate. The first v2
build regressed home mobile LCP to ~6 s because every server-rendered hero element started
transparent (route fade, avatar pop, typed `h1`), so the LCP became the intro button's
thumbnail, which only appears after hydration. Fixes:

- **Route fade** (`template.tsx` → `.page-in`): on a fresh load it is a 4 px slide only
  (`pageSlide`); the opacity fade (`pageIn`) runs only on client navigations (`html[data-nav]`).
- **Avatar** (the home LCP element, `next/image` `priority` + `fetchPriority="high"`): pops in
  with transform only (`avPop`), never from opacity 0.
- **Page `h1`** (`.profile-name`, `.page-title`): static on first load; it types in only after a
  client navigation. `html[data-nav]` is set by the Rift the first time it runs. Section
  headings below the fold still type in as they scroll into view.
- **Intro button thumbnail**: back to `loading="lazy"`, no `fetchpriority` — it is a blurred
  76 px decoration and must not compete with the avatar.

### JavaScript off the first-load path
- `Rift` and `DockPreviewCard` are loaded with `next/dynamic` (`ssr: false`) in `chrome.tsx`,
  each in its own chunk. The dock preview chunk is warmed on `pointerenter` / `focus` of the
  dock, so the first card still opens instantly.
- The Rift's canvas and rAF loop only run during a transition; at rest the overlay is
  `visibility: hidden` with `contain: strict`.
- Typing is CSS only (one span per glyph, opacity animation): no JS, no hydration cost.

### Smaller DOM and payload
- GitHub contribution calendar drawn on one `<canvas>` (`gh-heat.tsx`) instead of ~800 SVG
  nodes: home DOM 1659 → 898 nodes.
- Home project reels send only the fields the player renders (no `undefined` keys, stack
  capped at 4), and the home `ItemList` JSON-LD carries name + URL only (full CreativeWork
  nodes stay on `/work` and each case study). Smaller inline RSC payload.
- `fillBox()` (`src/lib/fill.ts`) replaces `next/image fill` with real width/height so the
  browser knows the aspect ratio before the file arrives (no "unsized images").

## Security changes

### Headers (`next.config.ts` → `headers()`, mirrored in `public/_headers` for static assets)
| Header | Value |
| --- | --- |
| `Content-Security-Policy` | `default-src 'self'`; scripts from self, inline, Google Tag Manager and Cloudflare Turnstile only (no `eval`); `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` (no `preload` — add it only once every subdomain is HTTPS-only) |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Permissions-Policy` | camera, microphone, geolocation, payment, usb, browsing-topics off; fullscreen and autoplay self only |
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `X-Robots-Tag: noindex, nofollow` | `/admin`, `/vault`, `/space`, `/api/*` |

Why `'unsafe-inline'` for scripts: pages are static/ISR (cached in KV), so a per-request nonce
is impossible without making every page dynamic, and Next inlines its RSC payload as
`<script>` tags. Hosts are still restricted, which is what blocks injected third-party loaders.

### Contact form guard (`src/lib/contact-guard.ts`, `src/app/api/contact/route.ts`)
In order, cheapest first:
1. Same-origin check (`Origin` must match), JSON content type only, 16 KB body cap.
2. zod schema: name 2–80, valid email ≤ 160, message 10–4000; control characters stripped,
   newlines removed from the name (no header injection).
3. Bots: honeypot fields (`company`, `website`) or a submit faster than 2.5 s → fake success.
4. Optional Cloudflare Turnstile — enforced only when `TURNSTILE_SECRET_KEY` is set; the widget
   renders only when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set at build time.
5. Rate limit: 3 messages / 10 min per IP and 30 / 10 min overall (protects the Resend quota),
   stored in the existing D1 `space_attempts` table under `contact:` scopes, in memory locally.
   Over the limit → `429` with `Retry-After`.
All responses are `no-store`. Field errors come back per field for the form to show inline.

### robots.txt
The hidden rooms (`/admin`, `/vault/…`, `/space`) are no longer listed: a `Disallow` line
advertises the path. They are kept out of search with `X-Robots-Tag` and a `noindex` meta tag
instead. `/api/` stays disallowed.

## Re-measuring
```sh
npm run build && npx next start -p 3100
sh arcv-v2/runhome.sh <outdir> http://localhost:3100   # 3 mobile + 2 desktop on /
sh arcv-v2/runwork.sh <outdir> http://localhost:3100   # 2 mobile + 2 desktop on /work
node arcv-v2/score.mjs <outdir>/*.json
```
