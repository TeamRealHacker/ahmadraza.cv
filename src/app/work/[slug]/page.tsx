import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectMedia } from "@/components/project-media";
import { getProjects } from "@/lib/projects-store";
import { site } from "@/data/site";
import { breadcrumbs, ldJson, projectNode, webPage } from "@/lib/schema";

type Params = { params: Promise<{ slug: string }> };

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getProjects()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const p = (await getProjects()).find((x) => x.slug === slug);
  if (!p) return { title: "Project not found", robots: { index: false } };
  const description = `${p.title} by Ahmad Raza (MrReal): ${p.description}`.slice(0, 200);
  return {
    title: `${p.title} — ${p.tagline}`,
    description,
    alternates: { canonical: `/work/${p.slug}` },
    openGraph: {
      type: "article",
      title: `${p.title} — a project by Ahmad Raza`,
      description,
      url: `/work/${p.slug}`,
      images: [{ url: p.image, alt: `${p.title} — ${p.tagline}` }],
    },
    twitter: { card: "summary_large_image", title: `${p.title} — Ahmad Raza`, description, images: [p.image] },
  };
}

export default async function CaseStudy({ params }: Params) {
  const { slug } = await params;
  const all = await getProjects();
  const index = all.findIndex((x) => x.slug === slug);
  if (index < 0) notFound();
  const p = all[index];
  const next = all[(index + 1) % all.length];
  const host = p.href ? p.href.replace(/^https?:\/\//, "").replace(/\/$/, "") : "";

  return (
    <main id="main">
      <header className="case-head wrap">
        <Link href="/work" className="crumb"><span aria-hidden="true">←</span> All work</Link>
        <h1 className="case-title">{p.title}</h1>
        <p className="case-tag">{p.tagline}</p>
        <dl className="case-facts">
          <div><dt>Role</dt><dd>{p.role}</dd></div>
          <div><dt>For</dt><dd>{p.client}</dd></div>
          <div><dt>Year</dt><dd>{p.year}</dd></div>
          <div>
            <dt>{p.href ? "Live" : "Stack"}</dt>
            <dd>
              {p.href ? (
                <a href={p.href} target="_blank" rel="noopener noreferrer" className="link-u">
                  {host} <span className="arrow arrow-ne" aria-hidden="true">↗</span>
                </a>
              ) : (
                p.stack.join(", ")
              )}
            </dd>
          </div>
        </dl>
      </header>

      <div className="wrap case-media">
        <ProjectMedia project={p} sizes="(max-width: 1240px) 100vw, 1180px" priority />
      </div>

      <section className="wrap case-body" aria-labelledby="overview">
        <div>
          <h2 id="overview" className="case-h2">Overview</h2>
          <p className="muted" style={{ marginTop: 14, fontSize: 15 }}>{p.stack.join(" · ")}</p>
        </div>
        <div>
          <p className="case-text">{p.longDescription}</p>
          <h3 className="visually-hidden">Highlights</h3>
          <ol className="case-list">
            {p.highlights.map((h, i) => (
              <li key={h}><span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>{h}</li>
            ))}
          </ol>
          <div className="case-cta">
            {p.href ? (
              <a href={p.href} target="_blank" rel="noopener noreferrer" className="btn">
                Visit {p.title} <span className="arrow arrow-ne" aria-hidden="true">↗</span>
              </a>
            ) : null}
            <Link href="/contact" className="btn-plain link-u">Start a project like this</Link>
          </div>
        </div>
      </section>

      {next && next.slug !== p.slug ? (
        <nav className="wrap" aria-label="Next project">
          <Link href={`/work/${next.slug}`} className="next">
            <span>
              <span className="next-label">Next project</span>
              <span className="next-title">{next.title} <span className="arrow" aria-hidden="true">→</span></span>
            </span>
            <span className="media" aria-hidden="true">
              <Image src={next.image} alt="" fill sizes="320px" className="media-img" />
            </span>
          </Link>
        </nav>
      ) : null}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            { ...webPage(`/work/${p.slug}`, `${p.title} — Ahmad Raza`, p.description), mainEntity: { "@id": `${site.url}/work/${p.slug}#work` } },
            projectNode(p),
            breadcrumbs([
              { name: "Ahmad Raza", path: "/" },
              { name: "Work", path: "/work" },
              { name: p.title, path: `/work/${p.slug}` },
            ]),
          ]),
        }}
      />
    </main>
  );
}
