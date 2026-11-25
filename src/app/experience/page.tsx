import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { EXPERIENCE } from "@/data/experience";
import { breadcrumbs, IDS, ldJson, webPage } from "@/lib/schema";
import { ogImages } from "@/lib/seo";

const TITLE = "Experience — Ahmad Raza";
const DESCRIPTION =
  "Experience of Ahmad Raza (MrReal): founder and full-stack developer at Team RealHackers since 2024, plus work with WASA Faisalabad and Minal Enterprises.";

export const metadata: Metadata = {
  title: "Experience",
  description: DESCRIPTION,
  alternates: { canonical: "/experience" },
  openGraph: { images: ogImages("experience", TITLE), title: TITLE, description: DESCRIPTION, url: "/experience" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ogImages("experience", TITLE) },
};

/** Only what Ahmad has given: no invented dates or titles (see data/experience.ts). */
export default function ExperiencePage() {
  return (
    <main id="main">
      <PageHead crumbs={[{ name: "Experience" }]} title="Experience" intro="Where I've worked and who I've worked with." />
      <section className="col" aria-label="Experience">
        <ol className="tl">
          {EXPERIENCE.map((e) => (
            <li key={e.org} className="tl-item" data-reveal>
              <p className="tl-when">{e.period ?? e.sector ?? ""}</p>
              <div>
                <h2 className="tl-org">{e.org}</h2>
                {e.role !== "Worked with" ? <p className="tl-role">{e.role}</p> : null}
                <p className="tl-note">{e.note}</p>
                <p className="tl-role" style={{ marginTop: 4, fontSize: 13 }}>{e.location}</p>
              </div>
            </li>
          ))}
        </ol>
        <p style={{ marginTop: 28, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <a href="/resume/Ahmad-Raza-Resume.pdf" download="Ahmad-Raza-Resume.pdf" className="btn">Download CV</a>
          <Link href="/work" className="btn btn-ghost">See the work →</Link>
        </p>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            { ...webPage("/experience", TITLE, DESCRIPTION, "ProfilePage"), mainEntity: { "@id": IDS.person } },
            {
              "@type": "ItemList",
              name: "Work experience",
              itemListElement: EXPERIENCE.map((e, i) => ({
                "@type": "ListItem",
                position: i + 1,
                item: {
                  "@type": "OrganizationRole",
                  roleName: e.role,
                  ...(e.period ? { startDate: "2024-01" } : {}),
                  name: e.org,
                  description: e.note,
                },
              })),
            },
            breadcrumbs([{ name: "Ahmad Raza", path: "/" }, { name: "Experience", path: "/experience" }]),
          ]),
        }}
      />
    </main>
  );
}
