import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { CopyEmail } from "@/components/copy-email";
import { PageHead } from "@/components/page-head";
import { SocialLinks } from "@/components/profile-bits";
import { site } from "@/data/site";
import { breadcrumbs, ldJson, webPage } from "@/lib/schema";
import { ogImages } from "@/lib/seo";
import { TypedHeading } from "@/components/typed";

const TITLE = "Contact Ahmad Raza";
const DESCRIPTION =
  "Contact Ahmad Raza (MrReal) and Team RealHackers for websites, apps, AI tools, logos, YouTube thumbnails and video editing. Email hello@ahmadraza.cv.";

export const metadata: Metadata = {
  title: "Contact",
  description: DESCRIPTION,
  alternates: { canonical: "/contact" },
  openGraph: { images: ogImages("contact", TITLE), title: TITLE, description: DESCRIPTION, url: "/contact" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ogImages("contact", TITLE) },
};

export default function ContactPage() {
  return (
    <main id="main">
      <PageHead crumbs={[{ name: "Contact" }]} title="Say hello" intro="Drop a message below — it lands straight in my inbox. Tell me what you want built, roughly when, and a link to anything you like." />
      <section className="col" aria-labelledby="form-title" id="message">
        <h2 id="form-title" className="visually-hidden">Send a message</h2>
        <ContactForm />
      </section>
      <section className="col sec" aria-label="Other ways to reach Ahmad">
        <div className="sec-head"><TypedHeading className="sec-title" text="Or email directly" /></div>
        <a href={`mailto:${site.email}`} className="mail-big link-u">{site.email}</a>
        <p style={{ marginTop: 16 }}><CopyEmail email={site.email} /></p>
        <div className="sec"><div className="sec-head"><TypedHeading className="sec-title" text="Elsewhere" /></div><SocialLinks /></div>
        <p className="muted" style={{ marginTop: 28, fontSize: 14 }}>Based in {site.location}, {site.country}. <span className="egg-hint" tabIndex={0} data-egg="every message lands in my inbox. even the weird ones.">Say hi anytime.</span></p>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            webPage("/contact", TITLE, DESCRIPTION, "ContactPage"),
            breadcrumbs([{ name: "Ahmad Raza", path: "/" }, { name: "Contact", path: "/contact" }]),
          ]),
        }}
      />
    </main>
  );
}
