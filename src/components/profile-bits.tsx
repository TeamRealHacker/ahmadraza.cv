import { SocialIcon } from "./icons";
import { site } from "@/data/site";

export function Cover() {
  return (
    <div className="cover" aria-hidden="true">
      <span className="cover-blob" />
      <span className="cover-blob" />
      <span className="cover-blob" />
      <span className="cover-blob" />
      <span className="cover-blob" />
    </div>
  );
}

export function SocialLinks() {
  return (
    <ul className="links" aria-label="Ahmad Raza elsewhere">
      {site.socials.map((s) => (
        <li key={s.label}>
          <a href={s.href} {...(s.href.startsWith("http") ? { target: "_blank", rel: "me noopener noreferrer" } : {})}>
            <SocialIcon name={s.icon} />
            {s.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

