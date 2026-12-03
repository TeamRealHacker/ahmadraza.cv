# Typing animation

Headings type themselves in, letter by letter, with a thin accent caret riding on the letter
being typed, then blinking twice at the end and fading.

Where: the home `h1` ("Ahmad Raza"), every `PageHead` title that is a plain string (Work,
Life, About, Experience, Contact, Socials, each case study…), the `sec-title` section
headings (What I do, Experience, Projects, GitHub, Kind words, Links, Path, Toolbox, …) and
the destination name inside the Rift transition.

## Why it costs nothing for SEO, LCP or accessibility

- **The real text is in the HTML.** `<Typed>` renders one inline `<span>` per character
  (no whitespace between them, so words still wrap as words). Crawlers, "view source",
  reader mode and copy/paste all get the plain string.
- **Only paint is animated.** Each glyph goes from `opacity: 0` to `1` on its own
  `animation-delay`. Nothing is inserted by JavaScript, nothing re-flows, and it works in
  Server Components with no hydration.
- **Short.** Total time is capped (~560 ms however long the line is, 14–42 ms per glyph).
- **The page's own `h1` never types on first load.** A glyph that starts at `opacity: 0` is
  not an LCP candidate, so the home name and the `PageHead` title paint instantly on a fresh
  load and only type in after a client navigation (the Rift sets `html[data-nav]`). See
  `docs/PERFORMANCE-SECURITY.md`.
- **Screen readers** read the heading's `aria-label` (the full text) once; the glyph spans
  are `aria-hidden`, so nothing is spelled out letter by letter.
- **Reduced motion** (`prefers-reduced-motion: reduce`) and print: every glyph is visible
  immediately, no caret.

## Files

| File | What |
| --- | --- |
| `src/components/typed.tsx` | `<Typed text>` (the glyph spans) and `<TypedHeading as text …>` (heading + aria-label) |
| `src/components/page-head.tsx` | Uses `<Typed>` for string titles |
| `src/app/globals.css` → *v2 — TYPING* | Glyph/caret animations, hold rules, reduced motion |

## When it plays

- Section headings: on first load and on every client-side navigation (the route
  `template.tsx` re-mounts the page, which restarts the CSS animations).
- Page `h1` (`.profile-name`, `.page-title`): only after a client-side navigation
  (`html[data-nav]`, set by the Rift on its first run). On a fresh load they are static.
- **Below the fold**, a heading waits until it scrolls into view: the reveal observer in
  `chrome.tsx` marks sections `data-rv` / `data-in`, and while a section is not yet in view
  its glyphs run a no-op `ttHold` animation. Switching back to `ttIn` restarts the typing from
  the first letter, even if it already ran during page load.
- **During a Rift transition** (`html[data-rift]`) page glyphs are paused, so they type after
  the blocks dissolve, not underneath them.

## Usage

```tsx
import { TypedHeading, Typed } from "@/components/typed";

<TypedHeading as="h2" id="do-title" className="sec-title" text="What I do" />

// custom element: put the text on the element yourself
<h1 className="page-title" aria-label={title}><Typed text={title} delay={120} total={400} /></h1>
```

Props: `text` (required), `delay` (ms before the first glyph, default 0), `total` (target
typing time in ms, default 560). Only use `aria-label` on elements that may carry one
(headings, links, buttons) — not on a `<p>` or `<span>`.

## Tweaking

- Caret colour/width: `.tt-c::after` (defaults to `var(--accent)`, `max(2px, .07em)`).
- End blink: `@keyframes ttCaretEnd`.
- Turn it off for one heading: render the plain text instead of `<TypedHeading>`.
