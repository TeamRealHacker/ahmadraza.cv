import type { CSSProperties, JSX } from "react";

/**
 * Type-in text, CSS only (works in Server Components, no JS, no hydration).
 *
 * The real text is in the HTML: every character is its own inline <span>, so
 * crawlers and "view source" read the plain string. Only the *paint* is
 * animated — each glyph flips from opacity 0 to 1 on its own delay, and a thin
 * caret (a ::after on the glyph being typed) rides along. Words still wrap as
 * words because there is no whitespace between the glyph spans.
 *
 * Accessibility: the heading carries the text as aria-label and the glyph
 * spans are aria-hidden, so screen readers announce one word, not letters.
 * prefers-reduced-motion → everything is visible at once (see globals.css).
 *
 * Timing: total typing time is capped (~560 ms) however long the line is.
 */
type TypedProps = { text: string; delay?: number; total?: number };

export function Typed({ text, delay = 0, total = 560 }: TypedProps) {
  const chars = Array.from(text);
  const step = Math.max(14, Math.min(42, Math.round(total / Math.max(1, chars.length))));
  /* words are wrapped so the glyphs can be inline-block (hover ripple, scatter
     egg) while lines still only break between words */
  const out: JSX.Element[] = [];
  let word: JSX.Element[] = [];
  const flush = (k: number) => { if (word.length) { out.push(<span key={`w${k}`} className="tt-w">{word}</span>); word = []; } };
  chars.forEach((c, i) => {
    if (/\s/.test(c)) { flush(i); out.push(<span key={i} className="tt-c tt-sp" style={{ "--i": i } as CSSProperties}>{c}</span>); }
    else word.push(<span key={i} className="tt-c" style={{ "--i": i } as CSSProperties}>{c}</span>);
  });
  flush(chars.length);
  return (
    <span className="tt" aria-hidden="true" style={{ "--tt-step": `${step}ms`, "--tt-d": `${delay}ms` } as CSSProperties}>
      {out}
    </span>
  );
}

type Tag = "h1" | "h2" | "h3";
type HeadingProps = { as?: Tag; text: string; delay?: number; total?: number } & Omit<JSX.IntrinsicElements["h2"], "children">;

/** A heading whose text types in. `text` is the accessible name and the HTML text. */
export function TypedHeading({ as = "h2", text, delay, total, ...rest }: HeadingProps) {
  const Tag = as;
  return (
    <Tag {...rest} aria-label={text}>
      <Typed text={text} delay={delay} total={total} />
    </Tag>
  );
}
