"use client";

import { useState } from "react";
import { DownloadIcon } from "./ui-icons";
import { play } from "@/lib/sound";
import { onResumeLink } from "./resume";

/** A physical-looking round key that opens the résumé viewer (falls back to /resume without JS). */
export function CvButton() {
  const [pressed, setPressed] = useState(false);
  return (
    <span className="cv-wrap">
      <a
        href="/resume"
        className={`cv-btn${pressed ? " is-pressed" : ""}`}
        aria-label="View Ahmad Raza's CV"
        aria-haspopup="dialog"
        aria-controls="resume-viewer"
        data-tip="View my CV"
        onClick={onResumeLink}
        onPointerDown={() => { setPressed(true); play("press"); }}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
      >
        <DownloadIcon />
      </a>
      <span className="cv-label" aria-hidden="true">CV · PDF</span>
    </span>
  );
}
