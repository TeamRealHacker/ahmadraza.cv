import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/data/projects";
import { projectVideo } from "@/data/project-videos";
import { LazyVideo } from "./lazy-video";
import { fillBox } from "@/lib/fill";

type Props = {
  project: Project;
  sizes: string;
  priority?: boolean;
  href?: string;
  /** "hover" in the showcase (still first, recording on hover); "auto" on case studies. */
  video?: "auto" | "hover" | false;
};

/** The big real visual for a project: crisp still first, recording on top when near. */
export function ProjectMedia({ project: p, sizes, priority = false, href, video = "auto" }: Props) {
  const shape = p.shape ?? "landscape";
  const rec = video ? projectVideo(p.slug) : undefined;
  const alt = `${p.title} — ${p.tagline}, screenshot`;
  const layers = (
    <>
      <Image
        src={p.image}
        alt={alt}
        {...fillBox()}
        sizes={shape === "landscape" ? sizes : "(max-width: 860px) 60vw, 420px"}
        priority={priority}
        className="media-img"
      />
      {rec && video ? <LazyVideo src={rec.src} mode={video} label={`${p.title} — screen recording`} /> : null}
    </>
  );
  const inner = shape === "landscape" ? layers : <span className="media-frame">{layers}</span>;
  const cls = `media media--${shape}`;
  if (href) {
    return (
      <Link href={href} className={cls} aria-label={`${p.title} case study`} data-rift-name={p.title}>
        {inner}
      </Link>
    );
  }
  return <div className={cls}>{inner}</div>;
}
