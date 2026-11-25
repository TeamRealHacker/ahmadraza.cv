"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="wrap lost">
      <h1 className="page-title">Something <em>broke.</em></h1>
      <p className="page-intro">A part of this page failed to load. Trying again usually fixes it.</p>
      <p style={{ marginTop: 32, display: "flex", gap: 24, flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" onClick={reset} className="btn" style={{ border: 0, cursor: "var(--cur-pointer, pointer)", font: "inherit" }}>Try again</button>
        <Link href="/" className="link-u">Home</Link>
      </p>
    </main>
  );
}
