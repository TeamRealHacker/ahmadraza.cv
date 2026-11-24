"use client";

import { useEffect, useState } from "react";
import { site } from "@/data/site";

type Repo = {
  name: string;
  description: string | null;
  language: string | null;
  stars: number | null;
  html_url: string | null;
  updated_at: string | null;
};

/**
 * Fallback list, verified 2026-11-03 from Ahmad's public GitHub profile.
 * Used ONLY if the live API fails. No star counts are claimed here — the
 * live route is the only source of star counts — and fallback items link to
 * the profile rather than to guessed per-repo URLs.
 */
const FALLBACK_REPOS: Repo[] = [
  { name: "NookNook", description: "Cozy offline notes desk for Windows", language: null, stars: null, html_url: null, updated_at: null },
  { name: "free-ui", description: "Free MIT UI templates, React 19 + TypeScript + Tailwind", language: null, stars: null, html_url: null, updated_at: null },
  { name: "Kanso UI", description: "React component library", language: null, stars: null, html_url: null, updated_at: null },
  { name: "GTA-REAL", description: "2D GTA-style game", language: null, stars: null, html_url: null, updated_at: null },
  { name: "Tide Island", description: "Interactive island for Windows", language: null, stars: null, html_url: null, updated_at: null },
  { name: "dotnote", description: "Minimal mono notes", language: null, stars: null, html_url: null, updated_at: null },
];

export function GithubRepos() {
  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/github-repos")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Repo[]) => {
        if (!cancelled && Array.isArray(d) && d.length) {
          /* Top 4 by stars, even if a cached API response predates the fix. */
          setRepos([...d].sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0)).slice(0, 4));
        } else if (!cancelled) { setRepos(FALLBACK_REPOS.slice(0, 4)); setUsingFallback(true); }
      })
      .catch(() => {
        if (!cancelled) { setRepos(FALLBACK_REPOS.slice(0, 4)); setUsingFallback(true); }
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <section aria-labelledby="github-repos-title" className="wrap" aria-busy={!repos}>
      <div className="split">
        <div className="split-aside">
          <h2 id="github-repos-title" className="section-title">Open <em>source</em></h2>
          <p>
            Code I publish on GitHub as{" "}
            <a href={`https://github.com/${site.handle}`} target="_blank" rel="me noopener noreferrer" className="link-u">@{site.handle}</a>.
            {usingFallback ? " Live data is unavailable right now, so this is a saved list." : ""}
          </p>
        </div>
        <ul className="rows">
          {(repos ?? Array.from({ length: 4 }, () => null)).map((repo, i) =>
            repo ? (
              <li key={repo.name} className="row">
                <span className="row-title">
                  <a href={repo.html_url ?? `https://github.com/${site.handle}`} target="_blank" rel="noopener noreferrer" className="link">
                    {repo.name} <span className="arrow arrow-ne" aria-hidden="true">↗</span>
                  </a>
                </span>
                <span className="row-note">
                  {repo.description ?? "—"}
                  {repo.language || typeof repo.stars === "number" ? (
                    <span style={{ display: "block", fontSize: 13, marginTop: 4 }}>
                      {[repo.language, typeof repo.stars === "number" ? `★ ${repo.stars}` : null].filter(Boolean).join(" · ")}
                    </span>
                  ) : null}
                </span>
              </li>
            ) : (
              <li key={i} className="row" aria-hidden="true">
                <span className="skeleton" style={{ height: 22, width: "60%" }} />
                <span className="skeleton" style={{ height: 18, width: "90%" }} />
              </li>
            ),
          )}
        </ul>
      </div>
    </section>
  );
}
