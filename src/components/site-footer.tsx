import Link from "next/link";
import { VisitorCounter } from "./visitor-counter";
import { SocialIcon } from "./icons";
import { NAV } from "./brand-mark";
import { site } from "@/data/site";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            <p className="foot-name">Ahmad Raza</p>
            <p className="foot-sub">
              Developer &amp; designer — MrReal online, founder of Team RealHackers (RealDevs). {site.location}, {site.country}.
            </p>
          </div>
          <div className="foot-col">
            <h2>Pages</h2>
            <ul>
              <li><Link className="link" href="/">Home</Link></li>
              {NAV.map((n) => (
                <li key={n.href}><Link className="link" href={n.href}>{n.label}</Link></li>
              ))}
            </ul>
          </div>
          <div className="foot-col">
            <h2>Elsewhere</h2>
            <ul>
              {site.socials.map((s) => (
                <li key={s.label}>
                  <a
                    className="link"
                    href={s.href}
                    {...(s.href.startsWith("http") ? { target: "_blank", rel: "me noopener noreferrer" } : {})}
                  >
                    <SocialIcon name={s.icon} width={14} height={14} />
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="foot-base">
          <span>© {year} Ahmad Raza · ahmadraza.cv</span>
          <VisitorCounter />
          <a href="#main">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
