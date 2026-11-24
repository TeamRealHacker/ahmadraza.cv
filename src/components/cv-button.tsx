"use client";

import { useState } from "react";
import { DownloadIcon } from "./ui-icons";
import { play } from "@/lib/sound";

/** A physical-looking round key that downloads the CV (public/ahmad-raza-cv.pdf). */
export function CvButton() {
  const [pressed, setPressed] = useState(false);
  return (
    <span className="cv-wrap">
      <a
        href="/ahmad-raza-cv.pdf"
        download="Ahmad-Raza-CV.pdf"
        className={`cv-btn${pressed ? " is-pressed" : ""}`}
        aria-label="Download Ahmad Raza's CV (PDF)"
        onPointerDown={() => { setPressed(true); play("press"); }}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onKeyDown={(e) => { if (e.key === "Enter") play("press"); }}
      >
        <DownloadIcon />
      </a>
      <span className="cv-label" aria-hidden="true">CV · PDF</span>
    </span>
  );
}
