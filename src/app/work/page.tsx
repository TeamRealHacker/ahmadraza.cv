import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { getProjects } from "@/lib/projects-store";
import { breadcrumbs, ldJson, projectNode, webPage } from "@/lib/schema";
import { ogImages } from "@/lib/seo";

/* Projects can be published from the admin console at runtime. */
export const revalidate = 3600;

const DESCRIPTION =
  "Work by Ahmad Raza (MrReal) and Team RealHackers — PK Launcher, Wispify, Nook, CenterFace AI, Kite and client sites: apps, AI tools and websites, designed and built end to end.";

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
          {all.map((p, n) => (
            <li key={p.slug} data-reveal>
              <Link href={`/work/${p.slug}`} className="wcard">
                <span className="wcard-img"><Image src={p.image} alt={`${p.title} — ${p.tagline}`} fill sizes="(max-width: 560px) 92vw, 320px" priority={n < 2} /></span>
                <h2 className="wcard-t">{p.title}</h2>
                <p className="wcard-s">{p.tagline}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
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
