import type { MetadataRoute } from "next";
import { site } from "@/data/site";
import { getProjects } from "@/lib/projects-store";

/* Projects can be published from the admin console at runtime. */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const projects = await getProjects();
  return [
    { url: site.url, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/work`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${site.url}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${site.url}/experience`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${site.url}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.6 },
    { url: `${site.url}/life`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${site.url}/socials`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${site.url}/resume`, lastModified: now, changeFrequency: "monthly", priority: 0.7, images: [`${site.url}/resume/page-1.jpg`] },
    ...projects.map((p) => ({
      url: `${site.url}/work/${p.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      images: [p.image.startsWith("http") ? p.image : `${site.url}${p.image}`],
    })),
  ];
}
