import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import "./prank.css";

/* VT323: the terminal readouts in the two rooms. Only these routes load (and preload) it. */
const term = localFont({
  src: "../../fonts/vt323.woff2",
  weight: "400",
  variable: "--font-term-face",
  display: "swap",
  preload: true,
  fallback: ["ui-monospace", "monospace"],
});

/* The red button's destination. Unlisted: not in the sitemap, never indexed. */
export const metadata: Metadata = {
  title: "Do not click",
  robots: { index: false, follow: false },
};

export default function PrankLayout({ children }: { children: ReactNode }) {
  return <div className={`prank-root ${term.variable}`}>{children}</div>;
}
