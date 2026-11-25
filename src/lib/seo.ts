/** On-brand Open Graph cards in /public/og (1200×630 JPEG), rendered by scripts/make-og.cjs. */
export function ogImages(name: "home" | "work" | "about" | "experience" | "contact" | "life" | "socials" | "resume", alt: string) {
  return [{ url: `/og/${name}.jpg`, width: 1200, height: 630, alt, type: "image/jpeg" }];
}

/** Case studies with a rendered card; projects added later from the admin fall back to the Work card. */
const PROJECT_CARDS = new Set<string>(["auto-max","centerface-ai","danger-agent-x","kite","minal-enterprises","nook","pk-launcher","pox","realxrtts","tark-place","wasa-app","wispify"]);

export function projectOgImages(slug: string, alt: string) {
  const url = PROJECT_CARDS.has(slug) ? `/og/work-${slug}.jpg` : "/og/work.jpg";
  return [{ url, width: 1200, height: 630, alt, type: "image/jpeg" }];
}
