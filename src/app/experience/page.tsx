import type { Metadata } from "next";
import Link from "next/link";
import { EXPERIENCE } from "@/data/experience";
import { breadcrumbs, ldJson, webPage } from "@/lib/schema";
import { ogImages } from "@/lib/seo";

const DESCRIPTION =
  "Experience of Ahmad Raza (MrReal): founder and full-stack developer at Team RealHackers since 2024, plus work with WASA Faisalabad and Minal Enterprises.";

export const metadata: Metadata = {
  title: "Experience",
  description: DESCRIPTION,
  alternates: { canonical: "/experience" },
  openGraph: {
    images: ogImages("experience", "Experience — Ahmad Raza"), title: "Experience — Ahmad Raza", description: DESCRIPTION, url: "/experience" },
  twitter: { card: "summary_large_image", images: ogImages("experience", "Experience — Ahmad Raza") },
};

/** Only what Ahmad has given: no invented dates or titles (see data/experience.ts). */
export default function ExperiencePage() {
  return (
    <main id="main">
      <header className="page-head wrap">
        <h1 className="page-title">Experi<em>ence</em></h1>
        <p className="page-intro">Where I&apos;ve worked and who I&apos;ve worked with. More gets added as it happens.</p>
      </header>
      <section className="wrap" aria-label="Experience">
        <ol className="exp">
          {EXPERIENCE.map((e) => (
            <li key={e.org} className="exp-row" data-reveal>
              <p className="exp-when">{e.period ?? e.sector ?? ""}</p>
              <div>
                <h2 className="exp-org">{e.org}</h2>
                {e.role !== "Worked with" ? <p className="exp-role">{e.role}</p> : null}
                <p className="exp-note">{e.note}</p>
                <p className="exp-note" style={{ fontSize: 14 }}>{e.location}</p>
              </div>
            </li>
          ))}
        </ol>
        <p style={{ marginTop: 40 }}>
          <Link href="/work" className="link-u">See the work</Link>
        </p>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            webPage("/experience", "Experience — Ahmad Raza", DESCRIPTION),
            breadcrumbs([{ name: "Ahmad Raza", path: "/" }, { name: "Experience", path: "/experience" }]),
          ]),
        }}
      />
    </main>
  );
}
