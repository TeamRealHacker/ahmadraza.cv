/**
 * Ahmad Raza — personal portfolio.
 * Profile details are his own; project data comes from https://realhackers.pages.dev/
 * and his own product sites. Nothing here is invented: every profile link
 * below is one he uses himself (site, GitHub profile README, LinkedIn).
 */
export const site = {
  name: "Ahmad Raza",
  /** Names people search for him by. Shown on the page and in JSON-LD. */
  alternateNames: ["ahmadraza", "MrReal", "RealMrHacker"],
  handle: "MrRealORG",
  domain: "ahmadraza.cv",
  /** Canonical origin: the apex. www 301-redirects here (Cloudflare redirect rule). */
  url: "https://ahmadraza.cv",
  title: "Ahmad Raza (MrReal) — Developer & Designer · Team RealHackers",
  role: "Founder & Developer",
  jobTitle: "Founder & Full-Stack Developer",
  description:
    "Ahmad Raza (MrReal, RealMrHacker) — developer & designer from Faisalabad and founder of Team RealHackers (RealDevs): websites, apps, AI tools, logos, YouTube thumbnails and video editing.",
  bio: "Founder & Developer at Team RealHackers. I build premium websites, AI-powered tools, software, automation systems and digital products. Self-taught, obsessed with details, performance and things that just work.",
  location: "Faisalabad, Punjab",
  country: "Pakistan",
  email: "hello@ahmadraza.cv",
  tagline: "Turning ambitious ideas into working products.",
  education: "Matriculation (Computer Science) → ICS → Self-Taught Software Developer & Technology Practitioner",
  experience: "Founder & Developer at Team RealHackers — building websites, AI tools, software products, automation systems and digital experiences.",
  skills: [
    "UX/UI", "AI", "Web Development", "Android", "iOS", "SEO", "Automation",
    "Software Engineering", "JavaScript", "React", "Python", "Cloud",
  ],
  /** What Team RealHackers takes on. */
  services: [
    { title: "Websites", note: "Fast, hand-built sites and stores — design, build and SEO." },
    { title: "Apps", note: "Desktop apps for Windows and mobile apps for Android." },
    { title: "AI tools & automation", note: "Agents, voice, video and workflow automation." },
    { title: "Logos & identity", note: "Marks, icons and the small details around a brand." },
    { title: "YouTube thumbnails", note: "Thumbnails designed to be clicked." },
    { title: "Video editing", note: "Edits, shorts and motion for channels and launches." },
  ],
  org: {
    name: "Team RealHackers",
    url: "https://realhackers.pages.dev",
    sameAs: [
      "https://www.youtube.com/@TeamRealHackers",
      "https://github.com/TeamRealHacker",
      "https://realhackers.pages.dev",
    ],
  },
  socials: [
    { label: "GitHub", href: "https://github.com/MrRealORG", icon: "github" },
    { label: "YouTube", href: "https://www.youtube.com/@TeamRealHackers", icon: "youtube" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/ahmadstack", icon: "linkedin" },
    { label: "X", href: "https://x.com/MrRealORG", icon: "x" },
    { label: "Email", href: "mailto:hello@ahmadraza.cv", icon: "mail" },
  ],
  /** Every public profile of his, for schema.org sameAs. */
  sameAs: [
    "https://github.com/MrRealORG",
    "https://github.com/TeamRealHacker",
    "https://www.linkedin.com/in/ahmadstack",
    "https://x.com/MrRealORG",
    "https://www.youtube.com/@TeamRealHackers",
  ],
} as const;
