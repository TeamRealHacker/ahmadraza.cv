/**
 * Ahmad Raza — personal portfolio.
 * Profile details are his own; project data comes from https://realhackers.pages.dev/
 * and his own product sites. Nothing here is invented: every profile link
 * below is one he uses himself (site, GitHub profile README, LinkedIn).
 */
export const site = {
  name: "Ahmad Raza",
  /** Names people search for him by. Shown on the page and in JSON-LD. */
  alternateNames: ["MrReal", "Mr Real", "Mr. Real", "RealMrHacker", "MrRealORG", "ahmadraza"],
  handle: "MrRealORG",
  domain: "ahmadraza.cv",
  /** Canonical origin: the apex. www 301-redirects here (Cloudflare redirect rule). */
  url: "https://ahmadraza.cv",
  title: "Ahmad Raza (MrReal) – Full Stack Developer & Designer",
  role: "Founder & Developer",
  jobTitle: "Full Stack Developer",
  description:
    "Ahmad Raza, known as MrReal (Mr Real), is a full stack developer & designer from Faisalabad, Pakistan and founder of Team RealHackers: websites, apps and AI tools.",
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
    { label: "LinkedIn", href: "https://www.linkedin.com/in/ahmadstack/", icon: "linkedin" },
    { label: "YouTube", href: "https://www.youtube.com/@TeamRealHackers", icon: "youtube" },
    { label: "Hugging Face", href: "https://huggingface.co/RealMrHacker", icon: "huggingface" },
    { label: "Wellfound", href: "https://wellfound.com/u/ahmad-raza-200", icon: "wellfound" },
    { label: "Peerlist", href: "https://peerlist.io/ahmadraza", icon: "peerlist" },
    { label: "Contra", href: "https://contra.com/ahmadstack", icon: "contra" },
    { label: "DEV", href: "https://dev.to/ahmadstack", icon: "dev" },
    { label: "Gravatar", href: "https://gravatar.com/ahmadstack", icon: "gravatar" },
    { label: "Email", href: "mailto:hello@ahmadraza.cv", icon: "mail" },
  ],
  /** Every public profile of his, for schema.org sameAs. */
  sameAs: [
    "https://github.com/MrRealORG",
    "https://www.linkedin.com/in/ahmadstack/",
    "https://www.youtube.com/@TeamRealHackers",
    "https://huggingface.co/RealMrHacker",
    "https://dev.to/ahmadstack",
    "https://peerlist.io/ahmadraza",
    "https://wellfound.com/u/ahmad-raza-200",
    "https://contra.com/ahmadstack",
    "https://gravatar.com/ahmadstack",
    "https://github.com/TeamRealHacker",
  ],
  /** Further profiles shown on /socials (all checked to answer 200, Nov 2026). */
  moreProfiles: [
    { label: "Hugging Face", sub: "huggingface.co/RealMrHacker", href: "https://huggingface.co/RealMrHacker" },
    { label: "DEV", sub: "dev.to/ahmadstack", href: "https://dev.to/ahmadstack" },
    { label: "Peerlist", sub: "peerlist.io/ahmadraza", href: "https://peerlist.io/ahmadraza" },
    { label: "Wellfound", sub: "wellfound.com/u/ahmad-raza-200", href: "https://wellfound.com/u/ahmad-raza-200" },
    { label: "Contra", sub: "contra.com/ahmadstack", href: "https://contra.com/ahmadstack" },
    { label: "Gravatar", sub: "gravatar.com/ahmadstack", href: "https://gravatar.com/ahmadstack" },
  ],
} as const;
