import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { GithubGraph } from "@/components/github-graph";
import { SocialIcon } from "@/components/icons";
import { site } from "@/data/site";
import { breadcrumbs, ldJson, profilePage } from "@/lib/schema";
import { ogImages } from "@/lib/seo";

const DESCRIPTION =
  "About Ahmad Raza — known online as MrReal and RealMrHacker. Self-taught developer and designer from Faisalabad, Punjab, and founder of Team RealHackers (RealDevs).";

export const metadata: Metadata = {
  title: "About Ahmad Raza (MrReal)",
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: {
    images: ogImages("about", "About Ahmad Raza (MrReal)"), type: "profile", title: "About Ahmad Raza (MrReal)", description: DESCRIPTION, url: "/about" },
  twitter: { card: "summary_large_image", images: ogImages("about", "About Ahmad Raza (MrReal)") },
};

export default function AboutPage() {
  return (
    <main id="main">
      <header className="page-head wrap">
        <h1 className="page-title">About <em>Ahmad</em></h1>
      </header>

      <div className="wrap about-grid">
        <figure className="portrait">
          <Image
            src="/images/avatar.webp"
            alt="Ahmad Raza's profile picture"
            width={400}
            height={400}
            sizes="(max-width: 860px) 220px, 360px"
            className="portrait-img"
            priority
          />
          <figcaption>{site.location}, {site.country}</figcaption>
        </figure>

        <div>
          <div className="prose">
            <p>
              I&apos;m <strong>Ahmad Raza</strong> — online I go by <strong>MrReal</strong> (and RealMrHacker). I&apos;m a
              self-taught developer and designer from Faisalabad, and the founder of <strong>Team RealHackers</strong>{" "}
              (RealDevs).
            </p>
            <p>{site.bio.replace("Founder & Developer at Team RealHackers. ", "")}</p>
            <p>
              Clients come to me for websites, apps, AI tools, logos, YouTube thumbnails and video edits. In between,
              I ship my own software — <Link href="/work/pk-launcher" className="link-u">PK Launcher</Link>,{" "}
              <Link href="/work/wispify" className="link-u">Wispify</Link> and{" "}
              <Link href="/work/nook" className="link-u">Nook</Link>.
            </p>
          </div>

          <section className="about-block" aria-labelledby="path">
            <h2 id="path">Path</h2>
            <ul className="rows">
              {site.education.split(" → ").map((step) => (
                <li key={step} className="row" style={{ gridTemplateColumns: "1fr" }}><span className="row-title">{step}</span></li>
              ))}
            </ul>
          </section>

          <section className="about-block" aria-labelledby="skills">
            <h2 id="skills">Toolbox</h2>
            <ul className="inline-list">
              {site.skills.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </section>

          <section className="about-block" aria-labelledby="gh">
            <h2 id="gh">On GitHub</h2>
            <GithubGraph />
          </section>

          <section className="about-block" aria-labelledby="find">
            <h2 id="find">Find me</h2>
            <ul className="rows">
              {site.socials.map((s) => (
                <li key={s.label} className="row">
                  <span className="row-title">
                    <a
                      href={s.href}
                      className="link"
                      {...(s.href.startsWith("http") ? { target: "_blank", rel: "me noopener noreferrer" } : {})}
                    >
                      <SocialIcon name={s.icon} width={16} height={16} style={{ display: "inline", marginRight: 10, verticalAlign: "-2px" }} />
                      {s.label}
                    </a>
                  </span>
                  <span className="row-note">{s.href.replace(/^mailto:|^https?:\/\/(www\.)?/g, "")}</span>
                </li>
              ))}
            </ul>
            <p style={{ marginTop: 28 }}>
              <Link href="/experience" className="link-u">Experience</Link>
              <span className="muted"> · </span>
              <Link href="/work" className="link-u">Work</Link>
            </p>
          </section>
        </div>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            profilePage("/about", "About Ahmad Raza (MrReal)", DESCRIPTION),
            breadcrumbs([{ name: "Ahmad Raza", path: "/" }, { name: "About", path: "/about" }]),
          ]),
        }}
      />
    </main>
  );
}
