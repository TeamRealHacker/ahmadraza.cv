import Link from "next/link";
import { HeroSky } from "@/components/hero-sky";
import { WorkIndex, WorkPlates } from "@/components/work-plates";
import { Reviews } from "@/components/reviews";
import { ContactBlock } from "@/components/contact-block";
import { site } from "@/data/site";
import { EXPERIENCE } from "@/data/experience";
import { getProjects } from "@/lib/projects-store";
import { ldJson, profilePage, projectNode } from "@/lib/schema";

/* Projects can be published from the admin console at runtime. */
export const revalidate = 3600;

const FEATURED = 5;

export default async function HomePage() {
  const all = await getProjects();
  const featured = all.slice(0, FEATURED);
  const more = all.slice(FEATURED);

  return (
    <main id="main">
      <HeroSky>
        <h1 id="hero-title" className="hx-name">
          <span className="hx-line"><span>Ahmad</span></span>{" "}
          <span className="hx-line"><span>Raza</span></span>
        </h1>
        <p className="hx-aka">
          <b>MrReal</b> · RealMrHacker · founder of <b>Team RealHackers</b>
        </p>
        <p className="hx-lede">
          Developer and designer from {site.location}. I build websites, apps and AI tools — plus the logos,
          thumbnails and edits around them — and ship my own software like PK Launcher, Wispify and Nook.
        </p>
        <div className="hx-actions">
          <a href="#work" className="hx-btn">
            See the work <span className="arrow" aria-hidden="true">↓</span>
          </a>
          <Link href="/contact" className="hx-link link-u">Start a project</Link>
        </div>
      </HeroSky>

      <section id="work" className="section wrap" aria-labelledby="work-title">
        <div className="section-head">
          <h2 id="work-title" className="section-title">Selected <em>work</em></h2>
          <Link href="/work" className="section-link link">
            All {all.length} projects <span className="arrow" aria-hidden="true">→</span>
          </Link>
        </div>
        <WorkPlates projects={featured} />
        {more.length ? (
          <div style={{ marginTop: "clamp(72px, 9vw, 128px)" }}>
            <h3 className="visually-hidden">More work</h3>
            <WorkIndex projects={more} />
          </div>
        ) : null}
      </section>

      <section className="section wrap" aria-labelledby="services-title">
        <div className="split">
          <div className="split-aside">
            <h2 id="services-title" className="section-title">What I <em>do</em></h2>
            <p>
              Through Team RealHackers I take on client work end to end — from the first sketch to the
              shipped thing.
            </p>
          </div>
          <ul className="rows">
            {site.services.map((s) => (
              <li key={s.title} className="row" data-reveal>
                <span className="row-title">{s.title}</span>
                <span className="row-note">{s.note}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section wrap" aria-labelledby="exp-title">
        <div className="split">
          <div className="split-aside">
            <h2 id="exp-title" className="section-title">Where I&apos;ve <em>worked</em></h2>
            <p>
              <Link href="/experience" className="link-u">Full experience</Link>
            </p>
          </div>
          <ul className="rows">
            {EXPERIENCE.map((e) => (
              <li key={e.org} className="row" data-reveal>
                <span className="row-title">{e.org}</span>
                <span className="row-note">
                  {e.role !== "Worked with" ? `${e.role}${e.period ? `, ${e.period}` : ""}` : e.note.replace(/\.$/, "")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Reviews />

      <ContactBlock />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            profilePage("/", site.title, site.description),
            {
              "@type": "ItemList",
              name: "Selected work by Ahmad Raza",
              itemListElement: all.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: projectNode(p) })),
            },
          ]),
        }}
      />
    </main>
  );
}
