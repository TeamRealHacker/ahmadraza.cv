import Link from "next/link";
import { VisitorCounter } from "./visitor-counter";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="col" style={{ paddingBottom: 110 }}>
      <div className="foot">
        <span>© {year} Ahmad Raza — known as MrReal · Team RealHackers</span>
        <VisitorCounter />
        <span>
          <Link href="/work">Work</Link> · <Link href="/contact">Contact</Link> ·{" "}
          <a href="https://commons.wikimedia.org/wiki/Commons:Work_With_Sounds" target="_blank" rel="noopener noreferrer" title="Projector sound: Work With Sounds (CC BY 4.0). Other sounds: Kenney (CC0).">Sound credits</a>
        </span>
      </div>
    </footer>
  );
}
