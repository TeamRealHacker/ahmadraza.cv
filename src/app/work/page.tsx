import type { Metadata } from "next";
import { WorkPlates } from "@/components/work-plates";
import { GithubRepos } from "@/components/github-repos";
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
      <header className="page-head wrap">
        <h1 className="page-title">Work</h1>
        <p className="page-intro">
          {all.length} projects — <strong>my own apps</strong>, AI tools and sites for clients. Each one designed,
          built and shipped by me.
        </p>
      </header>
      <section className="wrap" aria-label="Projects">
        <WorkPlates projects={all} headingLevel="h2" />
      </section>
      <div className="section">
        <GithubRepos />
      </div>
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
