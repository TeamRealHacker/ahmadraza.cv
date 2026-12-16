import type { Metadata } from "next";
import Link from "next/link";
import { ClickCount } from "./click-count";

export const metadata: Metadata = { title: "Nothing here", robots: { index: false, follow: false } };

export default function NothingHerePage() {
  return (
    <main id="main" className="prank prank-end">
      <div className="nh">
        <p className="nh-kick" aria-hidden="true">{"// end of the line"}</p>
        <h1 className="nh-title">nothing<br />here<span className="nh-dot">.</span></h1>
        <p className="nh-sub">told you not to click.</p>
        <ClickCount />
        <div className="nh-actions">
          <Link href="/" className="btn btn-solid">Take me home</Link>
          <Link href="/do-not-click" className="btn btn-ghost">Click it again?</Link>
        </div>
      </div>
    </main>
  );
}
