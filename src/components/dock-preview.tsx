"use client";

import type { CSSProperties, ReactNode } from "react";
import { EXPERIENCE } from "@/data/experience";
import { RESUME } from "@/lib/resume";
import { site } from "@/data/site";

/**
 * Dock hover previews — what's inside each page, as a tiny glass "window".
 *
 * Every card is a mini snapshot of the destination: a window bar with the
 * page's real URL, then the page's key content (Work → the first three project
 * shots, About → portrait + one line, Contact → the channels, …). The data is
 * static and tiny on purpose: nothing here is fetched on hover.
 * Card chrome, glass and the spring live in globals.css (DOCK PREVIEW v2).
 */
export type PreviewKey = "/" | "/work" | "/experience" | "/about" | "/life" | "/contact" | "/resume" | "/socials" | "theme";

/* the first three projects, same order as the home showcase and /work */
const TOP_WORK = [
  { src: "/images/centerface-ai.webp", title: "Centerface Ai", note: "AI video editor" },
  { src: "/images/doto-ui.webp", title: "Doto UI", note: "Dot-matrix React kit" },
  { src: "/images/minal-enterprises.webp", title: "Minal Enterprises", note: "Client site" },
];

const Img = ({ src, w, h, className }: { src: string; w: number; h: number; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img className={className} src={src} alt="" aria-hidden="true" width={w} height={h} loading="lazy" decoding="async" />
);

const Dot = () => <i className="dpv-dot" aria-hidden="true" />;

function Body({ k, dark }: { k: PreviewKey; dark: boolean }): ReactNode {
  switch (k) {
    case "/":
      return (
        <div className="dpv-hero">
          <Img src="/images/ahmad-raza.webp" w={48} h={48} className="dpv-avatar" />
          <div className="dpv-stack">
            <b className="dpv-title">Ahmad Raza</b>
            <span className="dpv-line">Known as MrReal · full stack developer &amp; designer</span>
            <span className="dpv-chips"><span>Faisalabad</span><span>Team RealHackers</span></span>
          </div>
        </div>
      );
    case "/work":
      return (
        <>
          <b className="dpv-title">Things I&apos;ve shipped</b>
          <ul className="dpv-shots">
            {TOP_WORK.map((p, i) => (
              <li key={p.src} style={{ "--k": i } as CSSProperties}>
                <Img src={p.src} w={84} h={53} />
                <span className="dpv-shot-t">{p.title}</span>
              </li>
            ))}
          </ul>
        </>
      );
    case "/experience":
      return (
        <>
          <b className="dpv-title">Experience</b>
          <ul className="dpv-rows">
            {EXPERIENCE.slice(0, 3).map((e, i) => (
              <li key={e.org} style={{ "--k": i } as CSSProperties}>
                <Dot />
                <span className="dpv-row-t">{e.org}</span>
                <span className="dpv-row-s">{e.period ?? e.role}</span>
              </li>
            ))}
          </ul>
        </>
      );
    case "/about":
      return (
        <div className="dpv-hero">
          <Img src="/images/avatar.webp" w={48} h={48} className="dpv-avatar" />
          <div className="dpv-stack">
            <b className="dpv-title">About me</b>
            <span className="dpv-line">Self-taught builder from Pakistan. Founder of Team RealHackers.</span>
          </div>
        </div>
      );
    case "/life":
      return (
        <>
          <b className="dpv-title">Life, unfiltered</b>
          <span className="dpv-moments" aria-hidden="true"><i /><i /><i /></span>
          <span className="dpv-line">Moments I post myself — leave a reaction.</span>
        </>
      );
    case "/contact":
      return (
        <>
          <b className="dpv-title">Say hello</b>
          <ul className="dpv-rows">
            <li style={{ "--k": 0 } as CSSProperties}><Dot /><span className="dpv-row-t">Email</span><span className="dpv-row-s">{site.email}</span></li>
            <li style={{ "--k": 1 } as CSSProperties}><Dot /><span className="dpv-row-t">Message</span><span className="dpv-row-s">Form → my inbox</span></li>
            <li style={{ "--k": 2 } as CSSProperties}><Dot /><span className="dpv-row-t">LinkedIn</span><span className="dpv-row-s">in/ahmadstack</span></li>
          </ul>
        </>
      );
    case "/resume":
      return (
        <div className="dpv-hero">
          <Img src={RESUME.thumb} w={46} h={64} className="dpv-page" />
          <div className="dpv-stack">
            <b className="dpv-title">Résumé</b>
            <span className="dpv-line">One page · view here or download the PDF</span>
          </div>
        </div>
      );
    case "/socials":
      return (
        <>
          <b className="dpv-title">Socials &amp; links</b>
          <span className="dpv-chips dpv-chips--wrap">
            {["GitHub", "LinkedIn", "YouTube", "X", "Hugging Face", "DEV", "Peerlist"].map((n) => <span key={n}>{n}</span>)}
          </span>
        </>
      );
    case "theme":
      return (
        <>
          <b className="dpv-title">{dark ? "Switch to light" : "Switch to dark"}</b>
          <span className="dpv-swatch" aria-hidden="true"><i data-m="light" data-on={!dark || undefined} /><i data-m="dark" data-on={dark || undefined} /></span>
        </>
      );
  }
}

const PATHS: Record<PreviewKey, string> = {
  "/": "ahmadraza.cv", "/work": "ahmadraza.cv/work", "/experience": "ahmadraza.cv/experience", "/about": "ahmadraza.cv/about",
  "/life": "ahmadraza.cv/life", "/contact": "ahmadraza.cv/contact", "/resume": "ahmadraza.cv/resume", "/socials": "ahmadraza.cv/socials", theme: "Appearance",
};

export function DockPreviewCard({ k, dark }: { k: PreviewKey; dark: boolean }) {
  return (
    <div className="dpv-in" key={k}>
      <div className="dpv-bar" aria-hidden="true">
        <span className="dpv-lights"><i /><i /><i /></span>
        <span className="dpv-url">{PATHS[k]}</span>
      </div>
      <div className="dpv-body">
        <Body k={k} dark={dark} />
      </div>
    </div>
  );
}
