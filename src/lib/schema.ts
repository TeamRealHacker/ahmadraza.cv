import { site } from "@/data/site";
import type { Project } from "@/data/projects";

/** Stable @id anchors so every page's JSON-LD points at the same entities. */
export const IDS = {
  person: `${site.url}/#person`,
  org: `${site.url}/#team-realhackers`,
  website: `${site.url}/#website`,
};

export function personNode() {
  return {
    "@type": "Person",
    "@id": IDS.person,
    name: site.name,
    alternateName: [...site.alternateNames],
    url: site.url,
    image: { "@type": "ImageObject", url: `${site.url}/images/ahmad-raza-800.webp`, width: 800, height: 800 },
    jobTitle: site.jobTitle,
    givenName: "Ahmad",
    familyName: "Raza",
    description: site.description,
    email: `mailto:${site.email}`,
    worksFor: { "@id": IDS.org },
    address: { "@type": "PostalAddress", addressLocality: "Faisalabad", addressRegion: "Punjab", addressCountry: "PK" },
    nationality: { "@type": "Country", name: "Pakistan" },
    homeLocation: {
      "@type": "Place",
      name: `${site.location}, ${site.country}`,
      address: { "@type": "PostalAddress", addressLocality: "Faisalabad", addressRegion: "Punjab", addressCountry: "PK" },
    },
    knowsAbout: [...site.skills],
    sameAs: [...site.sameAs],
  };
}

export function orgNode() {
  return {
    "@type": "Organization",
    "@id": IDS.org,
    name: site.org.name,
    alternateName: ["RealDevs", "Team RealHackers", "RealHackers", "TeamRealHackers"],
    url: site.org.url,
    logo: `${site.url}/icons/icon-512.png`,
    founder: { "@id": IDS.person },
    employee: { "@id": IDS.person },
    description:
      "Team RealHackers is Ahmad Raza's studio for websites, apps, AI tools, logos, YouTube thumbnails and video editing, based in Faisalabad, Punjab.",
    areaServed: "Worldwide",
    address: { "@type": "PostalAddress", addressLocality: "Faisalabad", addressRegion: "Punjab", addressCountry: "PK" },
    sameAs: [...site.org.sameAs],
  };
}

export function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": IDS.website,
    url: site.url,
    name: site.name,
    alternateName: ["MrReal", "Mr Real", "Ahmad Raza MrReal", "ahmadraza.cv"],
    description: site.description,
    inLanguage: "en",
    publisher: { "@id": IDS.person },
    author: { "@id": IDS.person },
  };
}

export function profilePage(path: string, name: string, description: string) {
  return {
    "@type": "ProfilePage",
    "@id": `${site.url}${path}#page`,
    url: `${site.url}${path}`,
    name,
    description,
    isPartOf: { "@id": IDS.website },
    mainEntity: { "@id": IDS.person },
    about: { "@id": IDS.person },
  };
}

export function webPage(path: string, name: string, description: string, type = "WebPage") {
  return {
    "@type": type,
    "@id": `${site.url}${path}#page`,
    url: `${site.url}${path}`,
    name,
    description,
    isPartOf: { "@id": IDS.website },
    about: { "@id": IDS.person },
  };
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${site.url}${it.path}`,
    })),
  };
}

export function projectNode(p: Project) {
  const image = p.image.startsWith("http") ? p.image : `${site.url}${p.image}`;
  const base = {
    "@id": `${site.url}/work/${p.slug}#work`,
    name: p.title,
    description: p.description,
    image,
    url: p.href || `${site.url}/work/${p.slug}`,
    mainEntityOfPage: `${site.url}/work/${p.slug}`,
    creator: { "@id": IDS.person },
    author: { "@id": IDS.person },
    ...(p.year ? { dateCreated: p.year } : {}),
    keywords: p.stack.join(", "),
  };
  if (p.app) {
    return {
      "@type": "SoftwareApplication",
      ...base,
      applicationCategory: p.app.category,
      operatingSystem: p.app.os,
      ...(p.app.free ? { isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } } : {}),
    };
  }
  return { "@type": "CreativeWork", ...base };
}

/** Serialise a graph safely for a <script type="application/ld+json">. */
export function ldJson(nodes: object[]) {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c");
}
