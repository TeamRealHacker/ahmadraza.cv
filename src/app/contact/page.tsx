import type { Metadata } from "next";
import { SocialIcon } from "@/components/icons";
import { CopyEmail } from "@/components/copy-email";
import { site } from "@/data/site";
import { breadcrumbs, ldJson, webPage } from "@/lib/schema";
import { ogImages } from "@/lib/seo";

const DESCRIPTION =
  "Contact Ahmad Raza (MrReal) and Team RealHackers for websites, apps, AI tools, logos, YouTube thumbnails and video editing. Email hello@ahmadraza.cv.";

export const metadata: Metadata = {
  title: "Contact",
  description: DESCRIPTION,
  alternates: { canonical: "/contact" },
  openGraph: {
    images: ogImages("contact", "Contact Ahmad Raza"), title: "Contact — Ahmad Raza", description: DESCRIPTION, url: "/contact" },
  twitter: { card: "summary_large_image", images: ogImages("contact", "Contact Ahmad Raza") },
};

export default function ContactPage() {
  return (
    <main id="main">
      <header className="page-head wrap">
        <h1 className="page-title">Say <em>hello</em></h1>
        <p className="page-intro">
          The fastest way to reach me is email. Tell me what you want built, roughly when, and a link to anything
          you like.
        </p>
      </header>
      <section className="wrap" aria-label="Ways to reach Ahmad">
        <p>
          <a href={`mailto:${site.email}`} className="contact-mail link-u" style={{ marginTop: 0 }}>{site.email}</a>
        </p>
        <p style={{ marginTop: 20 }}><CopyEmail email={site.email} /></p>

        <div className="split" style={{ marginTop: "clamp(56px, 8vw, 112px)" }}>
          <div className="split-aside">
            <h2 className="section-title">Else<em>where</em></h2>
          </div>
          <ul className="rows contact-rows">
            {site.socials.filter((s) => s.href.startsWith("http")).map((s) => (
              <li key={s.label} className="row">
                <span className="row-title">
                  <a href={s.href} target="_blank" rel="me noopener noreferrer" className="link">
                    <SocialIcon name={s.icon} width={16} height={16} /> {s.label}
                  </a>
                </span>
                <span className="row-note">{s.href.replace(/^https?:\/\/(www\.)?/, "")}</span>
              </li>
            ))}
            <li className="row">
              <span className="row-title">Based in</span>
              <span className="row-note">{site.location}, {site.country}.</span>
            </li>
          </ul>
        </div>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            webPage("/contact", "Contact Ahmad Raza", DESCRIPTION, "ContactPage"),
            breadcrumbs([{ name: "Ahmad Raza", path: "/" }, { name: "Contact", path: "/contact" }]),
          ]),
        }}
      />
    </main>
  );
}
