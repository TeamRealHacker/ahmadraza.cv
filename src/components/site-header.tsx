"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandMark, NAV } from "./brand-mark";
import { toggleTheme } from "@/lib/theme";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const headRef = useRef<HTMLElement>(null);

  /* Close the phone menu on navigation and on Escape. */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /* Hairline once the page has scrolled; transparent + light while over the
     dark home hero. Two IntersectionObservers, no scroll listener. */
  useEffect(() => {
    const head = headRef.current;
    if (!head || !("IntersectionObserver" in window)) return;
    const s = document.createElement("div");
    s.style.cssText = "position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none";
    document.body.prepend(s);
    const io = new IntersectionObserver(([e]) => head.classList.toggle("is-stuck", !e.isIntersecting));
    io.observe(s);
    const hero = document.querySelector(".hx");
    let ho: IntersectionObserver | null = null;
    if (hero) {
      ho = new IntersectionObserver(([e]) => head.classList.toggle("is-over", e.isIntersecting), {
        rootMargin: `0px 0px -${Math.max(0, window.innerHeight - 64)}px 0px`,
      });
      ho.observe(hero);
    } else head.classList.remove("is-over");
    return () => { io.disconnect(); ho?.disconnect(); s.remove(); };
  }, [pathname]);

  return (
    <header ref={headRef} className={`site-head${pathname === "/" ? " is-over" : ""}`}>
      <div className="wrap site-head-in">
        <Link href="/" className="brand" aria-label="Ahmad Raza — home">
          <BrandMark />
          <span>Ahmad Raza <span className="brand-sub">· MrReal</span></span>
        </Link>
        <nav className="nav" aria-label="Main">
          <ul className="nav-list">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="nav-link" aria-current={isActive(pathname, n.href) ? "page" : undefined}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <button type="button" className="icon-btn" onClick={toggleTheme} aria-label="Toggle dark mode" title="Toggle dark mode">
            <svg className="theme-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
            <svg className="theme-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
          </button>
          <button
            type="button"
            className="menu-btn"
            aria-expanded={open}
            aria-controls="menu-panel"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </nav>
      </div>
      <div id="menu-panel" className={`menu-panel ${open ? "is-open" : ""}`}>
        <ul>
          <li><Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Home <span aria-hidden="true">→</span></Link></li>
          {NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href} aria-current={isActive(pathname, n.href) ? "page" : undefined}>
                {n.label} <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
