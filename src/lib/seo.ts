/** Static, on-brand Open Graph cards in /public/og (1200×630). */
export function ogImages(name: "home" | "work" | "about" | "experience" | "contact" | "life", alt: string) {
  return [{ url: `/og/${name}.png`, width: 1200, height: 630, alt }];
}
