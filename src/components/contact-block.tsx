import Link from "next/link";
import { MatrixPills } from "./matrix-pills";
import { SocialIcon } from "./icons";
import { site } from "@/data/site";

/** Home-page contact section — the only place the Morpheus artwork lives. */
export function ContactBlock() {
  return (
    <section className="section wrap" aria-labelledby="contact-title">
      <div className="contact">
        <div>
          <h2 id="contact-title" className="contact-title">
            Got something <em>to build?</em>
          </h2>
          <a href={`mailto:${site.email}`} className="contact-mail link-u">
            {site.email}
          </a>
          <p className="contact-copy">
            A site, an app, a logo, a thumbnail or an edit — tell me what it is and when you need it.{" "}
            <Link href="/contact" className="link-u">More ways to reach me</Link>.
          </p>
          <ul className="contact-socials">
            {site.socials.filter((s) => s.href.startsWith("http")).map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="me noopener noreferrer" className="link">
                  <SocialIcon name={s.icon} width={14} height={14} /> {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <MatrixPills />
      </div>
    </section>
  );
}
