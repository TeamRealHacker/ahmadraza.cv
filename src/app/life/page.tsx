import type { Metadata } from "next";
import { LifeContent } from "@/components/life-content";
import { readBoard } from "@/lib/board";
import { site } from "@/data/site";
import { breadcrumbs, ldJson, webPage } from "@/lib/schema";
import "../legacy.css";
import { ogImages } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Life",
  description: `Life, unfiltered — moments ${site.name} (MrReal) posts himself, away from the screen. React with an emoji, or add an animated one.`,
  alternates: { canonical: "/life" },
  openGraph: {
    images: ogImages("life", "Life — moments from Ahmad Raza"),
    type: "website",
    url: `${site.url}/life`,
    title: `Life — ${site.name}`,
    description: "Moments Ahmad posts himself — react with an emoji, or add an animated one.",
  },
  twitter: {
    images: ogImages("life", "Life — moments from Ahmad Raza"),
    card: "summary_large_image",
    title: `Life — ${site.name}`,
    description: "Moments Ahmad posts himself — react with an emoji, or add an animated one.",
  },
};

export default async function LifePage() {
  const board = await readBoard();
  return (
    <>
      <LifeContent initialPosts={board.posts} initialCounts={board.counts} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            webPage("/life", "Life — Ahmad Raza", "Moments Ahmad Raza (MrReal) posts himself."),
            breadcrumbs([{ name: "Ahmad Raza", path: "/" }, { name: "Life", path: "/life" }]),
          ]),
        }}
      />
    </>
  );
}
