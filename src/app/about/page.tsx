import type { Metadata } from "next";
import { DncSlot } from "@/components/dnc-button";
import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { SocialLinks } from "@/components/profile-bits";
import { ReactionBar } from "@/components/reactions";
import { site } from "@/data/site";
import { breadcrumbs, ldJson, profilePage } from "@/lib/schema";
import { ogImages } from "@/lib/seo";
import { TypedHeading } from "@/components/typed";

const TITLE = "About Ahmad Raza (MrReal) – Full Stack Developer";
const DESCRIPTION =
  "About Ahmad Raza, known online as MrReal (Mr Real): self-taught full stack developer and designer from Faisalabad, Pakistan, founder of Team RealHackers.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: { images: ogImages("about", TITLE), type: "profile", title: TITLE, description: DESCRIPTION, url: "/about" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ogImages("about", TITLE) },
};

export default function AboutPage() {
  return (
    <main id="main">
      <PageHead crumbs={[{ name: "About" }]} title="About Ahmad Raza (MrReal)" />

      <div className="col" style={{ marginTop: 28 }}>
        <div className="about-top">
          <div className="avatar">
            <Image src="/images/ahmad-raza.webp" alt="Ahmad Raza (MrReal) profile picture" width={144} height={144} sizes="72px" priority />
          </div>
          <div>
            <p style={{ fontWeight: 600 }}>Ahmad Raza — known as MrReal</p>
            <p className="muted" style={{ fontSize: 14 }}>Full Stack Developer · RealMrHacker · {site.location}</p>
          </div>
        </div>

        <div className="prose" style={{ marginTop: 26 }}>
          <p>
            I&apos;m <strong>Ahmad Raza</strong> — online I go by <strong>MrReal</strong>{" "}(Mr Real). I&apos;m a <span className="egg-hint" tabIndex={0} data-egg="youtube university, class of forever.">self-taught</span> full stack developer
            and designer from Faisalabad, and the founder of <strong>Team RealHackers</strong> (RealDevs).
          </p>
          <p>{site.bio.replace("Founder & Developer at Team RealHackers. ", "")}</p>
          <p>
            Clients come to me for websites, apps, AI tools, logos, YouTube thumbnails and video edits. In between, I ship
            my own software — <Link href="/work/pk-launcher" className="link-u">PK Launcher</Link>,{" "}
            <Link href="/work/wispify" className="link-u">Wispify</Link> and <Link href="/work/nook" className="link-u">Flownook</Link>.
          </p>
        </div>

        <div style={{ marginTop: 22 }}>
          <ReactionBar target="about" label="Ahmad's about page" />
        </div>
      </div>

      <section className="col sec" aria-labelledby="path">
        <div className="sec-head"><TypedHeading id="path" className="sec-title" text="Path" /></div>
        <ol className="rows">
          {site.education.split(" → ").map((step, i) => (
            <li key={step} className="row"><span className="row-title">{step}</span><span className="row-note">{String(i + 1).padStart(2, "0")}</span></li>
          ))}
        </ol>
      </section>

      <div className="col"><DncSlot slot={0} of={2} /></div>
      <section className="col sec" aria-labelledby="skills">
        <div className="sec-head"><TypedHeading id="skills" className="sec-title" text="Toolbox" /></div>
        <ul className="chips">{site.skills.map((s) => <li key={s} className="chip">{s}</li>)}</ul>
      </section>

      <div className="col"><DncSlot slot={1} of={2} /></div>
      <section className="col sec" aria-labelledby="find">
        <div className="sec-head"><TypedHeading id="find" className="sec-title" text="Find Ahmad Raza (MrReal) online" /></div>
        <SocialLinks />
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            profilePage("/about", TITLE, DESCRIPTION),
            breadcrumbs([{ name: "Ahmad Raza", path: "/" }, { name: "About", path: "/about" }]),
          ]),
        }}
      />
    </main>
  );
}
