import { site } from "@/data/site";

/* ahmadraza.cv/email → opens a new mail to Ahmad.
   Not a 301: next.config redirects only accept http(s) targets, and on
   Cloudflare (OpenNext) a mailto: Location header gets rewritten against the
   request host. So this serves a tiny page that hands off to the mail app at
   once (meta refresh + script) and shows the address as a plain link. */
export const dynamic = "force-static";

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Email Ahmad Raza</title><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="0; url=mailto:${site.email}">
<link rel="canonical" href="${site.url}/contact">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.5 system-ui,sans-serif;background:#fbfbfa;color:#171716;text-align:center}
a{color:#4338ca}@media (prefers-color-scheme:dark){body{background:#0b0b0c;color:#ececea}a{color:#a5b4fc}}</style></head>
<body><main><h1 style="font-size:20px;font-weight:600">Opening your email app…</h1>
<p>Write to <a href="mailto:${site.email}">${site.email}</a> — or <a href="/contact">send a message here</a>.</p></main>
<script>location.replace("mailto:${site.email}")</script></body></html>`;

export function GET() {
  return new Response(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "public, max-age=86400" },
  });
}
