"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent as RMouseEvent } from "react";
import type React from "react";
import { usePathname } from "next/navigation";
import { play } from "@/lib/sound";
import { RESUME } from "@/lib/resume";


export const RESUME_EVENT = "ar:resume";
export function openResume() {
  window.dispatchEvent(new CustomEvent(RESUME_EVENT));
}
/** For <a href="/resume"> triggers: open the viewer in place, keep the link as the no-JS / new-tab fallback. */
export function onResumeLink(e: RMouseEvent<HTMLAnchorElement>) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  play("press");
  openResume();
}

export function DownloadGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11" /><path d="M7.5 11 12 15.5 16.5 11" /><path d="M5 19.5h14" />
    </svg>
  );
}
function OpenGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M19 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5H10" />
    </svg>
  );
}

/**
 * Modal viewer: a soft drawer slides in from the right and the page "feeds out"
 * of a graphite-and-indigo slot (clip reveal, transform/clip only). Native <dialog> gives the
 * focus trap, Esc and inert background for free.
 */
export function ResumeViewer() {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);

  const show = useCallback(() => {
    const d = ref.current;
    if (!d || d.open) return;
    setSeen(true);
    d.showModal();
    document.documentElement.toggleAttribute("data-resume", true);
    requestAnimationFrame(() => setOpen(true));
  }, []);
  const hide = useCallback(() => {
    const d = ref.current;
    if (!d || !d.open) return;
    setOpen(false);
    document.documentElement.toggleAttribute("data-resume", false);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => d.close(), reduce ? 0 : 380);
  }, []);

  useEffect(() => {
    window.addEventListener(RESUME_EVENT, show);
    return () => window.removeEventListener(RESUME_EVENT, show);
  }, [show]);

  return (
    <dialog
      ref={ref}
      id="resume-viewer"
      className={`rv-dlg${open ? " is-open" : ""}`}
      aria-labelledby="rv-title"
      onCancel={(e) => { e.preventDefault(); hide(); }}
      onClick={(e) => { if (e.target === e.currentTarget) hide(); }}
    >
      <div className="rv-in">
        <div className="rv-head">
          <div>
            <p className="rv-kick">Résumé · 1 page · PDF</p>
            <h2 id="rv-title" className="rv-title">Ahmad Raza <em>CV</em></h2>
          </div>
          <button type="button" className="rv-x" onClick={hide} aria-label="Close the résumé">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </div>
        <div className="rv-stage">
          <span className="rv-slot" aria-hidden="true" />
          <div className="rv-sheet">
            {seen ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={RESUME.page} alt="Ahmad Raza's résumé, page 1" width={RESUME.w} height={RESUME.h} decoding="async" />
            ) : null}
          </div>
        </div>
        <div className="rv-actions">
          <a className="btn btn-solid" href={RESUME.pdf} download={RESUME.file} onClick={() => play("press")}>
            <DownloadGlyph /> Download PDF
          </a>
          <a className="btn" href={RESUME.pdf} target="_blank" rel="noopener">
            <OpenGlyph /> Open
          </a>
        </div>
      </div>
    </dialog>
  );
}

/** Sheet of paper tucked in at the left edge (desktop). Hover pulls it out; click opens the viewer. */
export function ResumePeek() {
  const pathname = usePathname();
  if (pathname === "/resume" || pathname.startsWith("/admin") || pathname.startsWith("/vault")) return null;
  return (
    <a href="/resume" className="cv-peek" onClick={onResumeLink} aria-haspopup="dialog" aria-controls="resume-viewer" aria-label="CV — view Ahmad Raza's résumé" data-tip="Open my CV">
      <span className="cv-peek-sheet" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={RESUME.thumb} alt="" aria-hidden="true" width={150} height={212} loading="eager" fetchPriority="high" decoding="async" />
        <span className="cv-peek-tag">CV</span>
      </span>
    </a>
  );
}

/** A plain link to /resume that opens the viewer in place when JS is running. */
export function ResumeLink({ className, children, tip, ...rest }: { className?: string; children: React.ReactNode; tip?: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a href="/resume" className={className} onClick={onResumeLink} aria-haspopup="dialog" aria-controls="resume-viewer" data-tip={tip} {...rest}>
      {children}
    </a>
  );
}
