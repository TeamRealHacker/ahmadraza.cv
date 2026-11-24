"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LazyMotion, MotionConfig, domAnimation } from "framer-motion";
import { LifeGrid } from "./life-grid";
import type { LifePost } from "@/data/life";

export function LifeContent({
  initialPosts,
  initialCounts,
}: {
  initialPosts: LifePost[];
  initialCounts: Record<string, Record<string, number>>;
}) {
  /* Admin-only composer: true only after GET /api/admin returns 200 with the
     HttpOnly admin session cookie, so visitors never see it flash in. */
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/admin/status", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => { if (alive && d?.admin) setIsAdmin(true); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const openComposer = () => {
    window.dispatchEvent(new Event("ar:open-composer"));
    window.setTimeout(() => {
      document.getElementById("life-composer")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  };

  return (
    <main id="main" className="life-page">
      <header className="page-head wrap">
        <h1 className="page-title">Life, <em>unfiltered</em></h1>
        <p className="page-intro">
          Moments I post myself, away from the screen. React with an emoji — or add an animated one.
        </p>
        <div className="life-head-actions">
          {isAdmin ? (
            <button type="button" onClick={openComposer} className="btn" style={{ border: 0, cursor: "pointer", font: "inherit" }}>
              New moment
            </button>
          ) : null}
          <Link href="/work" className="link-u">See the work</Link>
        </div>
      </header>

      <div className="life-inner">
        <LazyMotion features={domAnimation}>
          <MotionConfig reducedMotion="user">
            <LifeGrid initialPosts={initialPosts} initialCounts={initialCounts} isAdmin={isAdmin} />
          </MotionConfig>
        </LazyMotion>
      </div>
    </main>
  );
}
