import { SocialIcon } from "@/components/icons";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { GithubIcon, LinkedinIcon, YoutubeIcon } from "@/components/icons";
import { ArrowUpRight, FileIcon, GlobeIcon, MailIcon, PinIcon } from "@/components/ui-icons";
import { ResumeLink } from "@/components/resume";
import { site } from "@/data/site";
import { getProjects } from "@/lib/projects-store";
import { breadcrumbs, ldJson, profilePage } from "@/lib/schema";
import { ogImages } from "@/lib/seo";
import "./socials.css";

/* Projects can be published from the admin console at runtime. */
export const revalidate = 3600;

const TITLE = "Ahmad Raza (MrReal) — Socials & links";
const DESCRIPTION =
  "Every link of Ahmad Raza, known as MrReal, in one place: GitHub, YouTube, LinkedIn, Hugging Face, DEV, Peerlist, his projects, résumé and email.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/socials" },
  openGraph: { images: ogImages("socials", TITLE), type: "profile", title: TITLE, description: DESCRIPTION, url: "/socials" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ogImages("socials", TITLE) },
};

type Item = { brand: string; title: string; sub: string; href: string; icon: ReactNode; tip: string };

const LINKS: Item[] = [
  { brand: "github", title: "GitHub", sub: "github.com/MrRealORG", href: "https://github.com/MrRealORG", icon: <GithubIcon />, tip: "Code & releases" },
  { brand: "youtube", title: "YouTube", sub: "@TeamRealHackers", href: "https://www.youtube.com/@TeamRealHackers", icon: <YoutubeIcon />, tip: "Watch on YouTube" },
  { brand: "linkedin", title: "LinkedIn", sub: "in/ahmadstack", href: "https://www.linkedin.com/in/ahmadstack/", icon: <LinkedinIcon />, tip: "Connect on LinkedIn" },
];
const STUDIO: Item[] = [
  { brand: "site", title: "Team RealHackers", sub: "realhackers.pages.dev — my studio", href: site.org.url, icon: <GlobeIcon />, tip: "The studio" },
  { brand: "github", title: "Team RealHackers on GitHub", sub: "github.com/TeamRealHacker", href: "https://github.com/TeamRealHacker", icon: <GithubIcon />, tip: "Team repos" },
];
const SHORT = [
  ["/github", "GitHub"], ["/linkedin", "LinkedIn"], ["/youtube", "YouTube"], ["/cv", "CV (PDF)"], ["/email", "Email"],
] as const;

function Row({ it }: { it: Item }) {
  return (
    <li>
      <a className="bio-link" data-brand={it.brand} href={it.href} target="_blank" rel="me noopener noreferrer" data-tip={it.tip}>
        <span className="bio-ico" aria-hidden="true">{it.icon}</span>
        <span><span className="bio-t">{it.title}</span><span className="bio-s">{it.sub}</span></span>
        <ArrowUpRight className="bio-go" />
      </a>
    </li>
  );
}

export default async function SocialsPage() {
  const projects = (await getProjects()).filter((p) => !p.confidential).slice(0, 6);
  return (
    <main id="main">
      <div className="bio">
        <div className="bio-avatar">
          <Image src="/images/ahmad-raza.webp" alt="Ahmad Raza (MrReal) profile picture" width={208} height={208} sizes="104px" priority fetchPriority="high" />
        </div>
        <h1 className="bio-name">Ahmad Raza <em>MrReal</em></h1>
        <p className="bio-role">Known as MrReal · {site.jobTitle}<span className="bio-org">Founder, Team RealHackers</span></p>
        <p className="bio-where"><PinIcon /> {site.location}, {site.country}</p>

        <ul className="bio-list" aria-label="Profiles">
          {LINKS.map((it) => <Row key={it.href} it={it} />)}
          <li>
            <ResumeLink className="bio-link" data-brand="resume" tip="Open my CV">
              <span className="bio-ico" aria-hidden="true"><FileIcon /></span>
              <span><span className="bio-t">Résumé</span><span className="bio-s">One page · view or download the PDF</span></span>
              <ArrowUpRight className="bio-go" />
            </ResumeLink>
          </li>
          <li>
            <a className="bio-link" data-brand="mail" href={`mailto:${site.email}`} data-tip="Write to me">
              <span className="bio-ico" aria-hidden="true"><MailIcon /></span>
              <span><span className="bio-t">Email</span><span className="bio-s">{site.email}</span></span>
              <ArrowUpRight className="bio-go" />
            </a>
          </li>
        </ul>

        <section className="bio-sec" aria-labelledby="more-t">
          <h2 id="more-t">More profiles</h2>
          <ul className="bio-list" style={{ marginTop: 0 }}>
            {site.moreProfiles.map((m) => <Row key={m.href} it={{ brand: "site", title: m.label, sub: m.sub, href: m.href, icon: <SocialIcon name={({"Hugging Face":"huggingface",DEV:"dev",Peerlist:"peerlist",Wellfound:"wellfound",Contra:"contra",Gravatar:"gravatar"} as Record<string,string>)[m.label] ?? "globe"} />, tip: m.label }} />)}
          </ul>
        </section>

        <section className="bio-sec" aria-labelledby="studio-t">
          <h2 id="studio-t">Studio</h2>
          <ul className="bio-list" style={{ marginTop: 0 }}>{STUDIO.map((it) => <Row key={it.href} it={it} />)}</ul>
        </section>

        <section className="bio-sec" aria-labelledby="proj-t">
          <h2 id="proj-t">Projects</h2>
          <ul className="bio-projects">
            {projects.map((p) => (
              <li key={p.slug}>
                <Link href={`/work/${p.slug}`} className="bio-proj">
                  <span className="bio-proj-img">
                    <Image src={p.image} alt="" width={320} height={200} sizes="(max-width: 520px) 45vw, 230px" />
                  </span>
                  <span className="bio-proj-t">{p.title}</span>
                  <span className="bio-proj-s">{p.tagline}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p style={{ marginTop: 12 }}><Link href="/work" className="sec-link">All work <span className="arrow" aria-hidden="true">→</span></Link></p>
        </section>

        <section className="bio-sec" aria-labelledby="short-t">
          <h2 id="short-t">Short links</h2>
          <ul className="bio-short">
            {SHORT.map(([href, label]) => (
              <li key={href}><a href={href} aria-label={`${label}: ahmadraza.cv${href}`}>ahmadraza.cv{href}</a></li>
            ))}
          </ul>
        </section>

        <p className="bio-foot"><Link href="/" className="link-u">ahmadraza.cv</Link> · <Link href="/contact" className="link-u">Send a message</Link></p>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            { ...profilePage("/socials", TITLE, DESCRIPTION), significantLink: [...site.sameAs, site.org.url, `${site.url}/resume`] },
            breadcrumbs([{ name: "Ahmad Raza", path: "/" }, { name: "Socials", path: "/socials" }]),
          ]),
        }}
      />
    </main>
  );
}
