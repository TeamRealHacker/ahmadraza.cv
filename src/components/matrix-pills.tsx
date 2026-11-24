"use client";

import Image from "next/image";
import Link from "next/link";

/**
 * The Morpheus artwork, shown once (home contact section). The hands are the
 * controls: blue goes back to the top, red opens the Life wall.
 * Lazy-loaded responsive image; the only motion is a slow zoom on hover.
 */
export function MatrixPills() {
  return (
    <figure className="pills" data-reveal>
      <div className="pills-stage">
        <Image
          src="/images/morpheus.webp"
          alt="Illustration of Morpheus from The Matrix holding out a blue pill in one hand and a red pill in the other"
          fill
          sizes="(max-width: 900px) 92vw, 480px"
          loading="lazy"
          className="pills-img"
        />
        <button
          type="button"
          className="pill-hit pill-hit--blue"
          aria-label="Blue pill: back to the top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <span>Back to the top</span>
        </button>
        <Link href="/life" className="pill-hit pill-hit--red" aria-label="Red pill: see the Life wall">
          <span>See real life</span>
        </Link>
      </div>
      <figcaption>
        <span>Blue: back to the top.</span>
        <span>Red: the Life wall.</span>
      </figcaption>
    </figure>
  );
}
