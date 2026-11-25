import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { DownloadIcon } from "@/components/ui-icons";
import { RESUME } from "@/lib/resume";
import { breadcrumbs, ldJson, webPage } from "@/lib/schema";
import { ogImages } from "@/lib/seo";
import { site } from "@/data/site";

const TITLE = "Résumé — Ahmad Raza (MrReal)";
const DESCRIPTION =
  "Ahmad Raza's one-page résumé: founder & full-stack developer at Team RealHackers, selected projects (PK Launcher, Flownook, POX, Wispify), skills and education. View or download the PDF.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/resume" },
  openGraph: { images: ogImages("resume", TITLE), type: "profile", title: TITLE, description: DESCRIPTION, url: "/resume" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ogImages("resume", TITLE) },
};

export default function ResumePage() {
  return (
    <main id="main" className="resume-page">
      <PageHead
        crumbs={[{ name: "Résumé" }]}
        title="Résumé"
        intro="One page: what I do, where I've worked and the things I've shipped. Download the PDF or reach me at hello@ahmadraza.cv."
      />
      <div className="col">
        <div className="resume-actions">
          <a className="btn btn-solid" href={RESUME.pdf} download={RESUME.file}><DownloadIcon /> Download PDF</a>
          <a className="btn" href={RESUME.pdf} target="_blank" rel="noopener">Open PDF</a>
          <Link className="btn btn-ghost" href="/socials">All my links →</Link>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="resume-paper"
          src={RESUME.page}
          alt="Ahmad Raza's résumé: Founder & Full-Stack Developer at Team RealHackers, selected projects, services, skills and education"
          width={RESUME.w}
          height={RESUME.h}
          fetchPriority="high"
          decoding="async"
        />
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            {
              ...webPage("/resume", TITLE, DESCRIPTION),
              primaryImageOfPage: { "@type": "ImageObject", url: `${site.url}${RESUME.page}`, width: RESUME.w, height: RESUME.h },
              associatedMedia: { "@type": "MediaObject", contentUrl: `${site.url}${RESUME.pdf}`, encodingFormat: "application/pdf", name: "Ahmad Raza — Résumé (PDF)" },
            },
            breadcrumbs([{ name: "Ahmad Raza", path: "/" }, { name: "Résumé", path: "/resume" }]),
          ]),
        }}
      />
    </main>
  );
}
