import type { Metadata } from "next";
import { SpaceView } from "@/components/space/space-view";
import "./space.css";
import { spaceDb } from "@/lib/space-db";
import { walletLinks } from "@/lib/space-links";

/* Unlisted: not in the nav, sitemap or footer. Reached by typing /space or the
   easter egg (type "space" anywhere on the site). */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Space",
  description: "A quiet corner.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
};

export default async function SpacePage() {
  const db = await spaceDb().catch(() => null);
  const links = await walletLinks(db).catch(() => walletLinks(null));
  return <SpaceView links={links} />;
}
