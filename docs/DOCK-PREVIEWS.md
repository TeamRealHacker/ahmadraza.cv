# Dock hover previews

Hovering (or keyboard-focusing) a dock item springs up a small frosted-glass "window" above
the dock that shows what is inside that page — not just a tooltip. Moving along the dock, the
same card glides from item to item and its content cross-fades.

| Item | Preview |
| --- | --- |
| Home | Avatar, name, "Known as MrReal…", location + studio chips |
| Work | The first three project screenshots with titles (same order as the site) |
| Experience | The first three entries with periods |
| About | Avatar + one line |
| Life | Three "moment" tiles + one line |
| Contact | The channels: email, form, LinkedIn |
| Résumé | The real first-page thumbnail |
| Socials | Chips for every profile |
| Theme | Light / dark swatches, current one ringed |

Every card has a window bar with three dots and the page's real URL
(`ahmadraza.cv/work`), so it reads as a snapshot of the destination.

## Files

| File | What |
| --- | --- |
| `src/components/dock-preview.tsx` | The card content for each item (`Body`) and the URL bar |
| `src/components/chrome.tsx` → `Dock` | Shows/positions the card (`onPv`, `offPv`, `placePv`) and the magnification spring. `DockPreviewCard` is loaded with `next/dynamic` and warmed on `pointerenter`/`focus` of the dock, so it never weighs on first load |
| `src/app/globals.css` → *DOCK PREVIEW v2* | Glass, spring easings, item animations, reduced-motion rules |
| `src/app/globals.css` → *DOCK* (`.dock-glass`) | The dock's own glass |

## How it looks and moves

- **Glass:** a translucent fill (`--glass-bg`, ~56–58% of the card colour), a white top
  sheen gradient, `backdrop-filter: blur(26px) saturate(1.9)`, a 1 px hairline border
  (`--glass-edge`), an inner top highlight (`--glass-hi`) and a two-layer soft shadow. The
  pointer under the card uses the same glass.
- **In / out:** the card scales from 0.9 and lifts 10 px while fading in, on a real damped
  spring (`--spring-pop`, ζ≈0.62 — a small overshoot); it leaves with a quick ease-out.
- **Gliding:** the wrapper moves to the hovered item with `--spring-glide` (ζ≈0.78), and is
  clamped to the viewport; the pointer keeps aiming at the item (`--pv-arrow`).
- **Content:** each item's content fades up 4 px, and list items / thumbnails pop in with a
  45 ms stagger.
- **Dock magnification** is unchanged (rAF spring, cosine fall-off, transform-only), and the
  dock glass got the same v2 treatment: thinner and more see-through, a specular top sheen
  (`.dock-glass::before`), a lit top edge, a darker bottom edge and a floor shadow.

Everything animates `transform` and `opacity` only; no layout, no React state per frame.

## Behaviour

- Mouse: opens after 260 ms of hovering (instant once a card is already open), closes 90 ms
  after leaving. Touch devices and screens ≤ 520 px get no preview.
- Keyboard: focusing a dock item with Tab (`:focus-visible`) opens its preview immediately;
  blur closes it. The card is `aria-hidden` (the links keep their own labels).
- A preview never survives a navigation.
- `prefers-reduced-motion`: no scale, no lift, no spring and no stagger — a 120 ms fade only.

## Tweaking

- **Content:** edit `Body()` in `dock-preview.tsx`. `TOP_WORK` holds the three Work
  thumbnails (keep them in the site's order); images are tiny and lazy.
- **Size:** `.dock-pv-card { width: 272px }`.
- **Spring feel:** `--spring-pop` / `--spring-glide` are CSS `linear()` curves generated from a
  damped spring. Re-generate with:

  ```js
  // z = damping ratio (lower = bouncier), w = stiffness, n = samples
  const spring = (z, w, n) => "linear(" + Array.from({ length: n + 1 }, (_, i) => {
    const T = (i / n) * w, wd = Math.sqrt(1 - z * z);
    return +(1 - Math.exp(-z * T) * (Math.cos(wd * T) + (z / wd) * Math.sin(wd * T))).toFixed(3);
  }).join(", ") + ")";
  spring(0.62, 11, 28); // --spring-pop
  ```
- **Open delay:** `260` in `onPv` (chrome.tsx).
