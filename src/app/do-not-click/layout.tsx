import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./prank.css";

/* The red button's destination. Unlisted: not in the sitemap, never indexed. */
export const metadata: Metadata = {
  title: "Do not click",
  robots: { index: false, follow: false },
};

export default function PrankLayout({ children }: { children: ReactNode }) {
  return children;
}
