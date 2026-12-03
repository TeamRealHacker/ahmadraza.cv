# Rift — the page transition

When you follow an internal link, the screen is covered by a sweep of blocks that grows out
from the point you clicked, the destination's name types itself in the middle, and as soon as
the new page has rendered the blocks dissolve to show it. The whole thing takes about
**600–700 ms**.

```
0 ms      click        blocks start growing from the click point     sound: rift.mp3
~140 ms                "ahmadraza.cv/work" + "Work" start typing
~190 ms   router.push  navigation starts (route is already prefetched)
~240 ms                cover fully closed
≥400 ms   new route    rendered → dissolve starts (random order, ~260 ms)
~650 ms                done, overlay hidden, page headings type in
```

## Files

| File | What |
| --- | --- |
| `src/components/rift.tsx` | The component: click interception, canvas animation, name label |
| `src/components/chrome.tsx` | Mounts `<Rift />` once for the whole site, via `next/dynamic` (`ssr: false`) so its code is a separate chunk off the first-load path. The Rift also sets `html[data-nav]` on its first run, which is what lets page titles type in after a client navigation |
| `src/app/globals.css` → *v2 — RIFT* | Overlay, label and name styles |
| `public/sounds/rift.mp3` | The sound (original, synthesised — see SOUNDS.md) |
| `scripts/gen-rift-sound.mjs` | Re-generates the sound (`node scripts/gen-rift-sound.mjs`, then ffmpeg) |

## How it works

- **One `<canvas>`** fixed over the page (`z-index: 9000`, below the custom cursor). It is
  `visibility: hidden` between transitions, so it costs nothing at rest.
- **One `requestAnimationFrame` loop** that only runs during a transition. No React state is
  touched per frame; the loop writes straight to the canvas.
- Each block has two random delays: a *sweep-in* delay (its distance from the click, plus
  jitter) and a *dissolve* delay (pure random). Blocks grow from their centre with an ease-out
  and shrink with an ease-in, so the dissolve reads as pixels popping away.
- Block size is `min(viewport) / 14`, at least 26 px (≈ 350 blocks on desktop, ≈ 430 on a
  phone). The canvas is capped at DPR 1.5. Both keep each frame well inside 16 ms.
- Colours are the page background and five near-identical tones — no neon, no saturated
  pops. Dark theme gets dark blocks, light theme light ones.
- The name is real text in the DOM (the same CSS typing as the page headings, see
  `docs/TYPING.md`). The overlay is `aria-hidden`; Next's route announcer already tells
  screen readers about the new page.

### Navigation is never held hostage

- The click is intercepted in the **capture phase**; `next/link` then sees `defaultPrevented`
  and leaves the navigation to the Rift, which calls `router.prefetch()` immediately and
  `router.push()` ~190 ms later, while the cover is closing. Links are prefetched by the dock
  and by `next/link` anyway, so the new route usually renders in a frame or two.
- The dissolve starts as soon as `usePathname()` reports the new route **and** the name has
  had time to type (`T.hold`). On a slow network the cover lifts after `T.maxWait` (3 s) no
  matter what, and a timer guarantees the overlay can never get stuck (e.g. background tab).
- While the cover is up, `html[data-rift]` pauses the page's own enter animations (typing,
  `.page-in`), so they play *after* the reveal instead of underneath the blocks.

### When it does not run

The click is left alone (normal Next navigation, or the browser default) for:

- `prefers-reduced-motion: reduce`, and hidden tabs
- modified clicks (⌘/Ctrl/Shift/Alt, middle click), `target="_blank"`, `download`
- external links, `mailto:`/`tel:`, same-page and hash-only links, file links (`*.pdf` …)
- `/resume` and anything with `aria-haspopup` (they open the résumé viewer in place)
- the hidden rooms (`/admin`, `/vault/…`)
- anything with `data-no-rift` on the link or an ancestor
- browser back/forward (an active rift is cancelled on `popstate`)

## Tweaking

All timings are in the `T` object at the top of `rift.tsx`:

| Key | Default | Effect |
| --- | --- | --- |
| `inSpread` | 170 | ms for the sweep to cross the screen |
| `inJitter` | 70 | random stagger per block on the way in |
| `inDur` | 120 | ms for one block to grow |
| `push` | 190 | when `router.push` fires |
| `nameAt` | 140 | when the name starts typing |
| `hold` | 400 | earliest dissolve |
| `outJitter` / `outDur` | 170 / 95 | dissolve stagger and per-block speed |
| `maxWait` | 3000 | give up waiting for a slow route |

- **Name shown:** a static map (`NAMES`) for the main routes; otherwise the link's
  `data-rift-name`, its `aria-label` (minus "case study"), its text if short, or the slug in
  title case. Project cards set `data-rift-name={project.title}`.
- **Opt a link out:** add `data-no-rift`.
- **Block size / palette:** `layout()` and `palette()` in `rift.tsx`.
- **Sound:** volume `rift: 0.2` in `src/lib/sound.ts`. It respects the speaker toggle
  (`ar_sound`) and reduced motion like every other sound, and is fetched the first time a
  link is hovered or touched so the first transition is not silent.
