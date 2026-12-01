import Image from "next/image";
import Link from "next/link";
import { CvButton } from "@/components/cv-button";
import { Projector } from "@/components/projector";
import { Reviews } from "@/components/reviews";
import { GithubSection } from "@/components/github-section";
import { IntroPlayer } from "@/components/intro-player";
import { Cover, SocialLinks } from "@/components/profile-bits";
import { LinkIcon, PinIcon } from "@/components/ui-icons";
import { site } from "@/data/site";
import { EXPERIENCE } from "@/data/experience";
import { getProjects } from "@/lib/projects-store";
import { ldJson, profilePage, projectNode } from "@/lib/schema";

/* Projects can be published from the admin console at runtime. */
export const revalidate = 3600;

export default async function HomePage() {
  const all = await getProjects();

  return (
    <main id="main">
      <Cover />
      <IntroPlayer />

      <header className="col profile">
        <div className="profile-top">
          <div className="avatar">
            <Image src="/images/ahmad-raza.webp" alt="Ahmad Raza (MrReal) profile picture" width={224} height={224} sizes="112px" priority fetchPriority="high" />
          </div>
          <CvButton />
        </div>
        <h1 className="profile-name">Ahmad Raza</h1>
        <p className="profile-handle">Known as <strong>MrReal</strong> · Full Stack Developer · Team RealHackers</p>
        <p className="profile-bio">
          Full stack developer &amp; designer. I build websites, apps and AI tools — and ship my own software like
          PK Launcher, Wispify, Flownook and POX.
        </p>
        <p className="profile-meta">
          <span><PinIcon /> {site.location}</span>
          <a href={site.org.url} target="_blank" rel="noopener noreferrer"><LinkIcon /> realhackers.pages.dev</a>
        </p>
        <div className="profile-actions">
          <Link href="/contact" className="btn btn-solid">Say hello</Link>
          <Link href="/work" className="btn">See work</Link>
        </div>
      </header>

      <section className="col sec" aria-labelledby="do-title">
        <div className="sec-head"><h2 id="do-title" className="sec-title">What I do</h2></div>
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
          <h2 id="exp-title" className="sec-title">Experience</h2>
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

      <div className="col"><Reviews /></div>

      <div className="col sec">
        <Projector
          reels={all.map((p) => ({
            slug: p.slug, title: p.title, tagline: p.tagline, image: p.image, shape: p.shape,
            stack: p.stack, year: p.year, href: p.href, repo: p.repo, accent: p.accent, confidential: p.confidential,
          }))}
        />
      </div>

      <GithubSection />

      <section className="col sec" aria-labelledby="links-title">
        <div className="sec-head"><h2 id="links-title" className="sec-title">Links</h2></div>
        <SocialLinks />
        <Link href="/contact#message" className="msg-cta">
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
              itemListElement: all.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${site.url}/work/${p.slug}`, item: projectNode(p) })),
            },
          ]),
        }}
      />
    </main>
  );
}
