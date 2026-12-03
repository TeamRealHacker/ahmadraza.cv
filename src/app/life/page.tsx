import type { Metadata } from "next";
import { LifeContent } from "@/components/life-content";
import { PageHead } from "@/components/page-head";
import { readBoard } from "@/lib/board";
import { site } from "@/data/site";
import { breadcrumbs, IDS, ldJson, webPage } from "@/lib/schema";
import { ogImages } from "@/lib/seo";

/* ISR instead of no-store: the wall is cached at the edge and re-rendered at
   most once a minute (and on demand after the owner posts). Reactions are
   fetched live by the client, so they never wait on this cache. */
export const revalidate = 60;

const TITLE = `Life — ${site.name}`;
const DESCRIPTION = `Life, unfiltered — moments ${site.name} (MrReal) posts himself, away from the screen. React with an emoji.`;

export const metadata: Metadata = {
  title: "Life",
  description: DESCRIPTION,
  alternates: { canonical: "/life" },
  openGraph: { images: ogImages("life", "Life — moments from Ahmad Raza"), type: "website", url: "/life", title: TITLE, description: DESCRIPTION },
  twitter: { images: ogImages("life", "Life — moments from Ahmad Raza"), card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default async function LifePage() {
  const board = await readBoard();
  return (
    <main id="main">
      <PageHead crumbs={[{ name: "Life" }]} title="Life" intro="Moments I post myself, away from the screen. Leave a reaction." />
      <div className="col"><LifeContent initialPosts={board.posts} /></div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson([
            {
              ...webPage("/life", TITLE, DESCRIPTION, "ImageGallery"),
              author: { "@id": IDS.person },
              associatedMedia: board.posts.slice(0, 30).map((p) => ({
                "@type": p.src ? "ImageObject" : "SocialMediaPosting",
                caption: p.caption,
                description: p.alt || p.caption,
                datePublished: p.date,
                author: { "@id": IDS.person },
                ...(p.src && !p.src.startsWith("data:") ? { contentUrl: p.src.startsWith("http") ? p.src : `${site.url}${p.src}` } : {}),
              })),
            },
            breadcrumbs([{ name: "Ahmad Raza", path: "/" }, { name: "Life", path: "/life" }]),
          ]),
        }}
      />
    </main>
  );
}
