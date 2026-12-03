import type { Metadata } from "next";
import Image from "next/image";
import { fillBox } from "@/lib/fill";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/page-head";
import { LockIcon } from "@/components/ui-icons";
import { GithubIcon } from "@/components/icons";
import { getProjects } from "@/lib/projects-store";
import { site } from "@/data/site";
import { breadcrumbs, ldJson, projectNode, webPage } from "@/lib/schema";
import { projectOgImages } from "@/lib/seo";
import { TypedHeading } from "@/components/typed";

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
  const full = `${p.title} by Ahmad Raza (MrReal): ${p.description}`;
  /* Keep snippets inside Google's ~160-character window, cut on a word. */
  const description = full.length <= 160 ? full : `${full.slice(0, 157).replace(/\s+\S*$/, "")}…`;
  return {
    title: `${p.title} — ${p.tagline}`,
    description,
    alternates: { canonical: `/work/${p.slug}` },
    openGraph: {
      type: "article",
      title: `${p.title} — a project by Ahmad Raza`,
      description,
      url: `/work/${p.slug}`,
      images: projectOgImages(p.slug, `${p.title} — ${p.tagline}, a project by Ahmad Raza`),
    },
    twitter: {
      card: "summary_large_image",
      title: `${p.title} — Ahmad Raza`,
      description,
      images: projectOgImages(p.slug, `${p.title} — ${p.tagline}, a project by Ahmad Raza`),
    },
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
      <PageHead crumbs={[{ name: "Work", href: "/work" }, { name: p.title }]} title={p.title} intro={p.tagline} />
      <div className="col">
        <div className={`case-media case-media--${p.shape ?? "landscape"}`}>
          <Image
            src={p.image}
            alt={p.confidential ? `${p.title} — abstract cover illustration (the real app is under NDA)` : `${p.title} — ${p.tagline}, screenshot`}
            fill
            sizes="(max-width: 700px) 92vw, 640px"
            priority
          />
          {p.confidential ? <span className="nda-badge nda-badge--lg"><LockIcon /> Confidential · NDA</span> : null}
        </div>
        <dl className="facts">
          <div><dt>Role</dt><dd>{p.role}</dd></div>
          <div><dt>For</dt><dd>{p.client}</dd></div>
          {p.year ? <div><dt>Year</dt><dd>{p.year}</dd></div> : null}
          {p.confidential ? <div><dt>Status</dt><dd>Under NDA</dd></div> : null}
          {p.href && !p.confidential ? <div><dt>Live</dt><dd><a href={p.href} target="_blank" rel="noopener noreferrer" className="link-u">{host} ↗</a></dd></div> : null}
        </dl>
        <section className="sec" aria-labelledby="overview" style={{ marginTop: 40 }}>
          <TypedHeading id="overview" className="sec-title" style={{ marginBottom: 12 }} text="Overview" />
          <div className="prose"><p>{p.longDescription}</p></div>
          <h3 className="visually-hidden">Highlights</h3>
          <ol className="hl">
            {p.highlights.map((h, i) => <li key={h}><span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>{h}</li>)}
          </ol>
          <p className="chips" style={{ marginTop: 18 }}>{p.stack.map((t) => <span key={t} className="chip">{t}</span>)}</p>
          {p.gallery?.length ? (
            <div className="case-gallery">
              {p.gallery.map((g) => (
                <figure key={g.src} className="case-shot" data-reveal>
                  <Image src={g.src} alt={g.alt} {...fillBox()} sizes="(max-width: 700px) 92vw, 640px" />
                </figure>
              ))}
            </div>
          ) : null}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 26 }}>
            {p.href && !p.confidential ? <a href={p.href} target="_blank" rel="noopener noreferrer" className="btn btn-solid">Visit {p.title} ↗</a> : null}
            {p.repo ? <a href={p.repo} target="_blank" rel="noopener noreferrer" className="btn"><GithubIcon /> GitHub</a> : null}
            <Link href="/contact" className={p.href || p.repo ? "btn" : "btn btn-solid"}>{p.confidential ? "Ask me about it" : "Start a project like this"}</Link>
          </div>
        </section>
        {next && next.slug !== p.slug ? (
          <nav className="sec" aria-label="Next project">
            <Link href={`/work/${next.slug}`} className="row" style={{ borderTop: "1px solid var(--line)" }}>
              <span className="row-title">Next: {next.title}</span>
              <span className="row-note">{next.tagline} <span className="arrow" aria-hidden="true">→</span></span>
            </Link>
          </nav>
        ) : null}
      </div>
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
