import { getProjects } from "@/lib/projects-store";
import { listLinks, seedLinks, type SpaceLink } from "@/lib/space-db";
import type { D1Client } from "@/lib/storage";

/** The wallet: D1 rows (seeded once from the site's profiles + live projects). */
export async function walletLinks(db: D1Client | null): Promise<SpaceLink[]> {
  const projects = await getProjects();
  if (!db) {
    /* no D1 (local dev): show the seed read-only */
    return seedLinks(projects).map((l, i) => ({ ...l, id: `seed${i}`, position: i }));
  }
  return listLinks(db, () => seedLinks(projects));
}
