import Link from "next/link";
import type { Project } from "@/data/projects";
import { ProjectMedia } from "./project-media";

/** The showcase: one large plate per project — words on the left, the real screen on the right. */
export function WorkPlates({ projects, headingLevel = "h3" }: { projects: Project[]; headingLevel?: "h2" | "h3" }) {
  const H = headingLevel;
  return (
    <div className="plates">
      {projects.map((p, i) => (
        <article key={p.slug} className="plate" aria-labelledby={`p-${p.slug}`}>
          <div className="plate-meta">
            <span className="plate-index" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
            <H id={`p-${p.slug}`} className="plate-title">
              <Link href={`/work/${p.slug}`}>{p.title}</Link>
            </H>
            <p className="plate-tag">{p.tagline}</p>
            <p className="plate-stack">{p.stack.join(" · ")} — {p.year}</p>
            <p className="plate-links">
              <Link href={`/work/${p.slug}`} className="link-u">Case study <span className="arrow" aria-hidden="true">→</span></Link>
              {p.href ? (
                <a href={p.href} target="_blank" rel="noopener noreferrer" className="link">
                  Live <span className="arrow arrow-ne" aria-hidden="true">↗</span>
                </a>
              ) : null}
            </p>
          </div>
          <ProjectMedia project={p} href={`/work/${p.slug}`} video="hover" sizes="(max-width: 860px) 100vw, 800px" />
        </article>
      ))}
    </div>
  );
}

export function WorkIndex({ projects }: { projects: Project[] }) {
  return (
    <ul className="index-list">
      {projects.map((p) => (
        <li key={p.slug}>
          <Link href={`/work/${p.slug}`} className="index-row">
            <span className="index-row-title">{p.title}</span>
            <span className="index-row-tag">{p.tagline}</span>
            <span className="arrow" aria-hidden="true">→</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
