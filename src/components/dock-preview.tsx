"use client";

import { EXPERIENCE } from "@/data/experience";
import { RESUME } from "@/lib/resume";

/** What each dock item holds — a tiny real snapshot, shown above the item on hover. */
export type PreviewKey = "/" | "/work" | "/experience" | "/about" | "/life" | "/contact" | "/resume" | "/socials" | "theme";

type Preview = { title: string; kicker?: string; lines: string[]; thumbs?: { src: string; alt: string }[]; portrait?: string; swatch?: boolean };

const team = EXPERIENCE[0];
const more = EXPERIENCE.slice(1).map((e) => e.org).join(", ");

export const PREVIEWS: Record<PreviewKey, Preview> = {
  "/": {
    title: "Ahmad Raza",
    kicker: "Home",
    lines: ["Known as MrReal", "Full stack developer & designer", "Faisalabad, Pakistan"],
    portrait: "/images/avatar.webp",
  },
  "/work": {
    title: "Things I've shipped",
    kicker: "Work",
    lines: ["Apps, sites and AI tools — with case studies"],
    thumbs: [
      { src: "/images/centerface-ai.webp", alt: "Centerface Ai" },
      { src: "/images/doto-ui.webp", alt: "Doto UI" },
      { src: "/images/pk-launcher.webp", alt: "PK Launcher" },
    ],
  },
  "/experience": {
    title: "Experience",
    kicker: "Experience",
    lines: [`${team.org} — ${team.role}`, team.period ?? "", more ? `Also worked with ${more}` : ""].filter(Boolean),
  },
  "/about": {
    title: "About me",
    kicker: "About",
    lines: ["Founder of Team RealHackers", "Self-taught, obsessed with details", "Websites, apps, AI tools & automation"],
  },
  "/life": {
    title: "Life",
    kicker: "Life",
    lines: ["Moments I post myself, away from the screen", "Leave a reaction"],
  },
  "/contact": {
    title: "Say hello",
    kicker: "Contact",
    lines: ["hello@ahmadraza.cv", "Write a message — I reply myself"],
  },
  "/resume": {
    title: "Résumé",
    kicker: "CV",
    lines: ["One page", "View or download the PDF"],
    portrait: RESUME.thumb,
  },
  "/socials": {
    title: "Socials & links",
    kicker: "Socials",
    lines: ["GitHub · LinkedIn · YouTube", "Hugging Face, DEV, Peerlist and more"],
  },
  theme: {
    title: "Theme",
    kicker: "Appearance",
    lines: ["Light or dark — tap to switch"],
    swatch: true,
  },
};

export function DockPreviewCard({ k, dark }: { k: PreviewKey; dark: boolean }) {
  const p = PREVIEWS[k];
  const lines = k === "theme" ? [dark ? "Switch to light" : "Switch to dark"] : p.lines;
  return (
    <div className="dpv-in" key={k}>
      {p.portrait ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={`dpv-portrait${k === "/resume" ? " is-page" : ""}`} src={p.portrait} alt="" width={44} height={k === "/resume" ? 62 : 44} loading="lazy" decoding="async" />
      ) : null}
      <div className="dpv-txt">
        <span className="dpv-kicker">{p.kicker}</span>
        <span className="dpv-title">{p.title}</span>
        {lines.map((l) => <span key={l} className="dpv-line">{l}</span>)}
        {p.thumbs ? (
          <span className="dpv-thumbs">
            {p.thumbs.map((t) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={t.src} src={t.src} alt="" width={72} height={45} loading="lazy" decoding="async" title={t.alt} />
            ))}
          </span>
        ) : null}
        {p.swatch ? (
          <span className="dpv-swatch" aria-hidden="true"><i data-m="light" /><i data-m="dark" /></span>
        ) : null}
      </div>
    </div>
  );
}
