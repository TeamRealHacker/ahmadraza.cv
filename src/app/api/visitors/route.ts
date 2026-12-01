import { NextResponse } from "next/server";
import { countVisit, readVisitorCount } from "@/lib/board";
import { clientIp, serverSecret, sha256 } from "@/lib/space-db";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/* Crawlers, previews, monitors, headless browsers and scripts. Real browsers
   never send these tokens; a missing user agent is treated as a bot too. */
const BOT = /bot|crawl|spider|slurp|scrap|fetch|preview|headless|lighthouse|pagespeed|chrome-lighthouse|gtmetrix|pingdom|uptime|monitor|statuscake|facebookexternalhit|embedly|quora link|whatsapp|skypeuripreview|vkshare|w3c_validator|curl|wget|httpie|python|java\/|go-http|okhttp|axios|node-fetch|undici|libwww|perl|ruby|php|postman|insomnia|phantomjs|selenium|puppeteer|playwright|cypress/i;

function isBot(req: Request): boolean {
  const ua = req.headers.get("user-agent") ?? "";
  if (ua.length < 20 || BOT.test(ua)) return true;
  /* a real page view comes from our own page via fetch() */
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return true;
  if (req.headers.get("purpose") === "prefetch" || req.headers.get("sec-purpose")?.includes("prefetch")) return true;
  return false;
}

/**
 * Cookieless unique visitor count. Each visitor is a salted SHA-256 of
 * IP + user agent + UTC day — one-way, rotated daily, never stored raw — so
 * every real visitor is counted once per day without any cookie or consent.
 * Bots get the current number and are not counted.
 */
export async function POST(req: Request) {
  if (isBot(req)) {
    return NextResponse.json({ count: await readVisitorCount(), counted: false }, { headers: NO_STORE });
  }
  const day = new Date().toISOString().slice(0, 10);
  const salt = (await serverSecret("visit_salt").catch(() => null)) ?? "local";
  const ua = req.headers.get("user-agent") ?? "";
  const visitor = (await sha256(`${salt}|${day}|${clientIp(req)}|${ua}`)).slice(0, 40);
  const count = await countVisit(day, visitor);
  return NextResponse.json({ count, counted: true }, { headers: NO_STORE });
}

export async function GET() {
  return NextResponse.json({ count: await readVisitorCount() }, { headers: NO_STORE });
}
