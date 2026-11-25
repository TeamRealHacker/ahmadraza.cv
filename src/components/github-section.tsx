import type { CSSProperties } from "react";
import { getGithub, type ContribDay } from "@/lib/github";
import { GithubIcon } from "./icons";
import { ForkIcon, StarIcon } from "./ui-icons";

/** Language colours as GitHub shows them (subset). */
const LANG: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f1e05a", HTML: "#e34c26", CSS: "#663399", Python: "#3572A5", Rust: "#dea584",
  Java: "#b07219", Kotlin: "#A97BFF", Dart: "#00B4AB", PHP: "#4F5D95", "C++": "#f34b7d", C: "#555555", Go: "#00ADD8", Shell: "#89e051",
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CELL = 10;
const GAP = 3;
const STEP = CELL + GAP;
const LEFT = 26;
const TOP = 16;

const fmt = (n: number) => n.toLocaleString("en-US");
function ago(iso: string) {
  const d = (Date.now() - +new Date(iso)) / 86400000;
  if (d < 1) return "today";
  if (d < 2) return "yesterday";
  if (d < 30) return `${Math.floor(d)} days ago`;
  if (d < 365) return `${Math.floor(d / 30)} mo ago`;
  return `${Math.floor(d / 365)} y ago`;
}
function niceDate(iso: string) {
  const d = new Date(iso + "T00:00:00Z");
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function Heatmap({ days }: { days: ContribDay[] }) {
  const weeks: (ContribDay | null)[][] = [];
  const months: { label: string; col: number }[] = [];
  let lastMonth = -1;
  for (const d of days) {
    const date = new Date(d.date + "T00:00:00Z");
    const dow = date.getUTCDay();
    if (!weeks.length || dow === 0) weeks.push(Array(7).fill(null));
    const col = weeks.length - 1;
    weeks[col][dow] = d;
    const mo = date.getUTCMonth();
    if (mo !== lastMonth && date.getUTCDate() <= 7) {
      months.push({ label: MONTHS[mo], col });
      lastMonth = mo;
    }
  }
  const width = LEFT + weeks.length * STEP;
  const height = TOP + 7 * STEP;
  const n = weeks.length;
  return (
    <svg className="gh-svg" viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label="Contribution calendar for the last year">
      {months.map((m) => (
        <text key={`${m.label}-${m.col}`} x={LEFT + m.col * STEP} y={10} className="gh-lbl">{m.label}</text>
      ))}
      {[["Mon", 1], ["Wed", 3], ["Fri", 5]].map(([l, r]) => (
        <text key={l} x={0} y={TOP + (r as number) * STEP + CELL - 1} className="gh-lbl">{l}</text>
      ))}
      {weeks.map((w, c) => (
        <g key={c} style={{ "--c": c, "--n": n } as CSSProperties}>
          {w.map((d, r) =>
            d ? (
              <rect key={d.date} x={LEFT + c * STEP} y={TOP + r * STEP} width={CELL} height={CELL} rx={2.5} className={`gh-c gh-l${d.level}`}>
                <title>{`${d.count === 0 ? "No" : fmt(d.count)} contribution${d.count === 1 ? "" : "s"} on ${niceDate(d.date)}`}</title>
              </rect>
            ) : null,
          )}
        </g>
      ))}
    </svg>
  );
}

export async function GithubSection() {
  const gh = await getGithub();
  const c = gh.contributions;
  return (
    <section className="col sec gh" aria-labelledby="gh-title">
      <div className="sec-head">
        <h2 id="gh-title" className="sec-title">GitHub</h2>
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
                <div className="gh-heat" data-reveal>
                  <Heatmap days={c.days} />
                </div>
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
