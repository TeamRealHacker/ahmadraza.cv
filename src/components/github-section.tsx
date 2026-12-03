import type { CSSProperties } from "react";
import { getGithub } from "@/lib/github";
import { GhHeat } from "./gh-heat";
import { GithubIcon } from "./icons";
import { ForkIcon, StarIcon } from "./ui-icons";
import { TypedHeading } from "@/components/typed";

/** Language colours as GitHub shows them (subset). */
const LANG: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f1e05a", HTML: "#e34c26", CSS: "#663399", Python: "#3572A5", Rust: "#dea584",
  Java: "#b07219", Kotlin: "#A97BFF", Dart: "#00B4AB", PHP: "#4F5D95", "C++": "#f34b7d", C: "#555555", Go: "#00ADD8", Shell: "#89e051",
};

const fmt = (n: number) => n.toLocaleString("en-US");
function ago(iso: string) {
  const d = (Date.now() - +new Date(iso)) / 86400000;
  if (d < 1) return "today";
  if (d < 2) return "yesterday";
  if (d < 30) return `${Math.floor(d)} days ago`;
  if (d < 365) return `${Math.floor(d / 30)} mo ago`;
  return `${Math.floor(d / 365)} y ago`;
}

export async function GithubSection() {
  const gh = await getGithub();
  const c = gh.contributions;
  return (
    <section className="col sec gh" aria-labelledby="gh-title">
      <div className="sec-head">
        <TypedHeading id="gh-title" className="sec-title" text="GitHub" />
        <a href={gh.profileUrl} className="sec-link" target="_blank" rel="noopener noreferrer">@{gh.user} <span className="arrow" aria-hidden="true">↗</span></a>
      </div>

      <div className="gh-card">
        <div className="gh-top">
          <div className="gh-id">
            <span className="gh-mark" aria-hidden="true"><GithubIcon /></span>
            <div>
              <p className="gh-total">
                {c ? <><b>{fmt(c.total)}</b> contributions</> : <>Contributions</>}
              </p>
              <p className="gh-sub">{c ? "in the last year" : "Couldn’t reach GitHub right now — the graph will be back shortly."}</p>
            </div>
          </div>
          <a href={gh.profileUrl} target="_blank" rel="noopener noreferrer" className="btn btn-solid gh-follow">
            <GithubIcon /> Follow
          </a>
        </div>

        {c ? (
          <>
            {/* mirrored twice so a narrow screen starts scrolled to the latest weeks */}
            <div className="gh-scroll">
              <div className="gh-flip">
                {/* one <canvas>, compact props (start date + one digit per day) */}
                <GhHeat
                  start={c.days[0]?.date ?? ""}
                  levels={c.days.map((d) => Math.max(0, Math.min(4, d.level))).join("")}
                  counts={c.days.map((d) => d.count)}
                  label={`GitHub contribution calendar: ${fmt(c.total)} contributions in the last year, ${c.longestStreak} day longest streak`}
                />
              </div>
            </div>
            <div className="gh-foot">
              <ul className="gh-stats">
                <li><b>{c.currentStreak}</b> day streak</li>
                <li><b>{c.longestStreak}</b> longest streak</li>
                {c.best && c.best.count > 0 ? <li><b>{c.best.count}</b> best day</li> : null}
                {gh.profile ? <li><b>{fmt(gh.profile.publicRepos)}</b> public repos</li> : null}
                {gh.profile ? <li><b>{fmt(gh.profile.followers)}</b> followers</li> : null}
              </ul>
              <span className="gh-legend" aria-hidden="true">
                Less {[0, 1, 2, 3, 4].map((l) => <i key={l} className={`gh-l${l}`} />)} More
              </span>
            </div>
          </>
        ) : null}
      </div>

      {gh.repos.length ? (
        <ul className="gh-repos">
          {gh.repos.map((r, k) => (
            <li key={r.name} data-reveal style={{ "--k": k } as CSSProperties}>
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="gh-repo">
                <span className="gh-repo-t">
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.71 1.71.75.75 0 0 1-1.06 1.06A2.49 2.49 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.71A2.49 2.49 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.09a.25.25 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z" /></svg>
                  {r.name}
                </span>
                <span className="gh-repo-d">{r.description || "No description yet."}</span>
                <span className="gh-repo-m">
                  {r.language ? <span><i className="gh-dot" style={{ background: LANG[r.language] ?? "var(--faint)" }} />{r.language}</span> : null}
                  <span><StarIcon /> {r.stars}</span>
                  {r.forks ? <span><ForkIcon /> {r.forks}</span> : null}
                  <span className="gh-ago">Updated {ago(r.pushedAt)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
