import { site } from "@/data/site";

/**
 * Plain-text robots.txt. The hidden rooms (/admin, /vault/…, /space) are NOT
 * listed here any more: a Disallow line advertises the path to anyone who
 * reads robots.txt. They send "X-Robots-Tag: noindex, nofollow" instead
 * (next.config.ts → headers()), plus a noindex meta tag.
 */
export function GET() {
  const body = `User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${site.url}/sitemap.xml
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
