import type { Metadata } from "next";
import { DncSlot } from "@/components/dnc-button";
import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { OpenSource } from "@/components/open-source";
import { LockIcon } from "@/components/ui-icons";
import { getProjects } from "@/lib/projects-store";
import { fillBox } from "@/lib/fill";
import { breadcrumbs, ldJson, projectNode, webPage } from "@/lib/schema";
import { ogImages } from "@/lib/seo";

/* Projects can be published from the admin console at runtime. */
export const revalidate = 3600;

const DESCRIPTION =
  /* 147 chars: inside the 140–155 window search engines show without truncating */
  "Work by Ahmad Raza (MrReal) and Team RealHackers: PK Launcher, Wispify, Flownook, POX, CenterFace AI and client sites. Apps, AI tools and websites.";

export const metadata: Metadata = {
  title: "Work — apps, AI tools & websites",
  description: DESCRIPTION,
  alternates: { canonical: "/work" },
  openGraph: {
    images: ogImages("work", "Work by Ahmad Raza"), title: "Work — Ahmad Raza", description: DESCRIPTION, url: "/work" },
  twitter: { card: "summary_large_image", images: ogImages("work", "Work by Ahmad Raza") },
};

export default async function WorkPage() {
  const all = await getProjects();
  return (
    <main id="main">
      <PageHead crumbs={[{ name: "Work" }]} title="Work" intro={`${all.length} projects — my own apps, AI tools and sites for clients.`} />
      <section className="col" aria-label="Projects">
        <ul className="grid-work">
          {all.map((p, n) => {
            const shape = p.shape ?? "landscape";
            return (
              <li key={p.slug} data-reveal className="wcard-li">
                <Link href={`/work/${p.slug}`} data-rift-name={p.title} className="wcard" style={{ "--accent": p.accent } as CSSProperties}>
                  <span className={`wcard-img wcard-img--${shape}`}>
                    {shape !== "landscape" ? (
                      <Image src={p.image} alt="" aria-hidden="true" {...fillBox(200, 125)} sizes="200px" className="wcard-bg" />
                    ) : null}
                    <Image
                      src={p.image}
                      alt={`${p.title} — ${p.tagline}`}
                      {...fillBox()}
                      sizes="(max-width: 640px) 92vw, 340px"
                      priority={n < 2}
                      className="wcard-pic"
                    />
                    <span className="wcard-num" aria-hidden="true">{p.number}</span>
                    {p.confidential ? <span className="nda-badge"><LockIcon /> Confidential · NDA</span> : null}
                  </span>
                  <div className="wcard-body">
                    <div className="wcard-row">
                      <h2 className="wcard-t">{p.title}</h2>
                      {p.year ? <span className="wcard-year">{p.year}</span> : null}
                    </div>
                    <span className="wcard-s">{p.tagline}</span>
                    <span className="wcard-tags">
                      {p.stack.slice(0, 3).map((t) => <span key={t} className="tag">{t}</span>)}
                    </span>
                    <span className="wcard-cta">{p.confidential ? "About this project" : "Case study"} <span className="arrow" aria-hidden="true">→</span></span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="col"><DncSlot slot={0} of={2} /></div>
      <OpenSource id="oss-work-title" />
      <div className="col"><DncSlot slot={1} of={2} /></div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            { ...webPage("/work", "Work — Ahmad Raza", DESCRIPTION, "CollectionPage"), hasPart: all.map(projectNode) },
            breadcrumbs([{ name: "Ahmad Raza", path: "/" }, { name: "Work", path: "/work" }]),
          ]),
        }}
      />
    </main>
  );
}
