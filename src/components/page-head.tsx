import Link from "next/link";
import type { ReactNode } from "react";
import { Typed } from "./typed";

/** Quiet page header: breadcrumb, title, one line of intro. */
export function PageHead({ crumbs, title, intro }: { crumbs: { name: string; href?: string }[]; title: ReactNode; intro?: ReactNode }) {
  return (
    <header className="col page-head">
      <nav aria-label="Breadcrumb" className="crumbs">
        <Link href="/">Ahmad Raza</Link>
        {crumbs.map((c) => (
          <span key={c.name} style={{ display: "contents" }}>
            <span aria-hidden="true">/</span>
            {c.href ? <Link href={c.href}>{c.name}</Link> : <span aria-current="page">{c.name}</span>}
          </span>
        ))}
      </nav>
      {/* plain-string titles type in (CSS only); the h1 keeps the text as its accessible name */}
      {typeof title === "string" ? (
        <h1 className="page-title" aria-label={title}><Typed text={title} /></h1>
      ) : (
        <h1 className="page-title">{title}</h1>
      )}
      {intro ? <p className="page-intro">{intro}</p> : null}
    </header>
  );
}
