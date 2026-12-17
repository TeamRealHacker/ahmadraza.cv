import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { CvButton } from "@/components/cv-button";
import { Projector, type Reel } from "@/components/projector";
import { Reviews } from "@/components/reviews";
import { GithubSection } from "@/components/github-section";
import { OpenSource } from "@/components/open-source";
import { IntroPlayer } from "@/components/intro-player";
import { Cover, SocialLinks } from "@/components/profile-bits";
import { LinkIcon, PinIcon } from "@/components/ui-icons";
import { site } from "@/data/site";
import { EXPERIENCE } from "@/data/experience";
import { getProjects } from "@/lib/projects-store";
import { ldJson, profilePage } from "@/lib/schema";
import { TypedHeading } from "@/components/typed";

/* Projects can be published from the admin console at runtime. */
export const revalidate = 3600;

export default async function HomePage() {
  const all = await getProjects();

  return (
    <main id="main">
      <Cover />
      <Suspense fallback={null}><IntroPlayer /></Suspense>

      <header className="col profile">
        <div className="profile-top">
          <div className="avatar">
            <Image src="/images/ahmad-raza.webp" alt="Ahmad Raza (MrReal) profile picture" width={224} height={224} sizes="112px" priority fetchPriority="high" />
          </div>
          <CvButton />
        </div>
        <TypedHeading as="h1" className="profile-name" text="Ahmad Raza" />
        <p className="profile-handle">Known as <strong className="egg-hint" tabIndex={0} data-egg="yes, it's really my handle.">MrReal</strong> · Team RealHackers</p>
        <p className="profile-bio">
          Full stack developer &amp; designer. I build websites, apps and AI tools — and ship my own software like
          PK Launcher, Wispify, Flownook and <span className="egg-hint" tabIndex={0} data-egg="no, not the disease.">POX</span>.
        </p>
        <p className="profile-meta">
          <span><PinIcon /> <span className="egg-hint" tabIndex={0} data-egg="chai capital of my heart ☕">{site.location}</span></span>
          <a href={site.org.url} target="_blank" rel="noopener noreferrer"><LinkIcon /> realhackers.pages.dev</a>
        </p>
        <div className="profile-actions">
          <Link href="/contact" className="btn btn-solid" data-quip="i reply fast. usually.">Say hello</Link>
          <Link href="/work" className="btn" data-quip="the good stuff is in here →">See work</Link>
        </div>
      </header>

      <section className="col sec" aria-labelledby="do-title">
        <div className="sec-head"><TypedHeading id="do-title" className="sec-title" text="What I do" /></div>
        <ul className="rows">
          {site.services.map((s) => (
            <li key={s.title} className="row" data-reveal>
              <span className="row-title">{s.title}</span>
              <span className="row-note">{s.note}</span>
            </li>
          ))}
        </ul>
      </section>


      <section className="col sec" aria-labelledby="exp-title">
        <div className="sec-head">
          <TypedHeading id="exp-title" className="sec-title" text="Experience" />
          <Link href="/experience" className="sec-link">More <span className="arrow" aria-hidden="true">→</span></Link>
        </div>
        <ul className="rows">
          {EXPERIENCE.map((e) => (
            <li key={e.org} className="row" data-reveal>
              <span className="row-title">{e.org}</span>
              <span className="row-note">{e.period ?? e.sector ?? "Worked with"}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="col"><Suspense fallback={null}><Reviews /></Suspense></div>

      <div className="col sec">
        <Suspense fallback={null}>
        <Projector
          reels={all.map((p) => {
            /* only what the player renders, no undefined keys: keeps the inline RSC payload small */
            const r: Reel = { slug: p.slug, title: p.title, tagline: p.tagline, image: p.image };
            if (p.shape) r.shape = p.shape;
            if (p.stack?.length) r.stack = p.stack.slice(0, 4);
            if (p.year) r.year = p.year;
            if (p.href) r.href = p.href;
            if (p.repo) r.repo = p.repo;
            if (p.accent) r.accent = p.accent;
            if (p.confidential) r.confidential = true;
            return r;
          })}
        />
        </Suspense>
      </div>

      {/* separate Suspense boundaries: React hydrates each on its own and yields
          between them, so no single hydration task blocks input for long */}
      <Suspense fallback={null}><GithubSection /></Suspense>

      <Suspense fallback={null}><OpenSource /></Suspense>

      <section className="col sec" aria-labelledby="links-title">
        <div className="sec-head"><TypedHeading id="links-title" className="sec-title" text="Links" /></div>
        <SocialLinks />
        <Link href="/contact#message" className="msg-cta" data-quip="lands straight in my inbox. no bots. (mostly)">
          <span className="msg-cta-t">Have a project in mind?</span>
          <span className="msg-cta-s">Send me a message — it lands straight in my inbox.</span>
          <span className="msg-cta-go" aria-hidden="true">Write <span className="arrow">→</span></span>
        </Link>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            profilePage("/", site.title, site.description),
            {
              "@type": "ItemList",
              name: "Projects by Ahmad Raza",
              /* name + url only: the full CreativeWork nodes live on /work and each case study */
              itemListElement: all.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${site.url}/work/${p.slug}`, name: p.title })),
            },
          ]),
        }}
      />
    </main>
  );
}
