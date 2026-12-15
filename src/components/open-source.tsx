import { OSS_PRS, OSS_REPOS } from "@/data/open-source";
import { TypedHeading } from "./typed";

/** Merged PRs in other people's projects, grouped by repo; every row opens the PR on GitHub. */
export function OpenSource({ id = "oss-title" }: { id?: string }) {
  return (
    <section className="col sec oss" aria-labelledby={id}>
      <div className="sec-head">
        <TypedHeading id={id} className="sec-title" text="Open source" />
        <span className="sec-link oss-count">{OSS_PRS.length} merged PRs</span>
      </div>
      <div className="oss-groups">
        {OSS_REPOS.map((r) => {
          const prs = OSS_PRS.filter((p) => p.repo === r.repo);
          if (!prs.length) return null;
          return (
            <div key={r.repo} className="oss-group" data-reveal>
              <div className="oss-repo">
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="oss-name">{r.name}</a>
                <span className="oss-about">{r.about}</span>
                {r.shipped ? (
                  <a href={r.shipped.url} target="_blank" rel="noopener noreferrer" className="chip oss-ship">Shipped in {r.shipped.tag}</a>
                ) : null}
              </div>
              <ul className="rows">
                {prs.map((p) => (
                  <li key={p.n}>
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="row oss-pr" aria-label={`${r.name} pull request #${p.n}: ${p.title} (merged)`}>
                      <span className="row-title">{p.title}</span>
                      <span className="row-note"><span className="oss-merged" aria-hidden="true" />#{p.n}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
