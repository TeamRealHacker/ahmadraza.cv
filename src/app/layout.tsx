import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import localFont from "next/font/local";
import { Chrome } from "@/components/chrome";
import { SiteFooter } from "@/components/site-footer";
import { DncFloat } from "@/components/dnc-button";
import { Intro } from "@/components/intro";
import { Providers } from "@/components/providers";
import { themeInitScript } from "@/lib/theme";
import { site } from "@/data/site";
import { ldJson, orgNode, personNode, websiteNode } from "@/lib/schema";
import "./globals.css";
import { ogImages } from "@/lib/seo";
import { gaInitScript } from "@/lib/analytics";
import { Analytics } from "@/components/analytics";

/* Geist, subset to Latin (70 KB → 25 KB). */
const sans = localFont({
  src: "../fonts/geist-latin.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
  preload: true,
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

/* Instrument Serif italic: tiny accents only, never preloaded. */
const serifItalic = localFont({
  src: "../fonts/instrument-serif-italic.woff2",
  weight: "400",
  style: "italic",
  variable: "--font-instrument-italic",
  display: "swap",
  preload: false,
});

/* Instrument Serif (upright) for his name and the footer line: the one display face, preloaded. */
const nameFont = localFont({
  src: "../fonts/instrument-serif.woff2",
  weight: "400",
  variable: "--font-name-face",
  display: "swap",
  preload: true,
  fallback: ["Iowan Old Style", "Georgia", "serif"],
});

/* Silkscreen: the pixel/ASCII bits (button label, footer kicker). Tiny, never preloaded. */
const pixelFont = localFont({
  src: [
    { path: "../fonts/silkscreen.woff2", weight: "400" },
    { path: "../fonts/silkscreen-bold.woff2", weight: "700" },
  ],
  variable: "--font-pixel-face",
  display: "swap",
  preload: false,
  fallback: ["ui-monospace", "monospace"],
});

/* Patrick Hand SC: comic lettering for the speech bubbles. Fetched the first time a bubble shows. */
const comicFont = localFont({
  src: "../fonts/patrick-hand-sc.woff2",
  weight: "400",
  variable: "--font-comic-face",
  display: "swap",
  preload: false,
  fallback: ["Comic Sans MS", "Chalkboard SE", "ui-rounded", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s — Ahmad Raza (MrReal)` },
  description: site.description,
  applicationName: "Ahmad Raza",
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  keywords: ["Ahmad Raza", "Ahmad Raza MrReal", "MrReal", "Mr Real", "Mr. Real", "ahmadraza", "RealMrHacker", "MrRealORG", "full stack developer", "Team RealHackers", "TeamRealHackers", "RealHackers", "RealDevs", "developer", "designer", "Faisalabad"],
  alternates: { canonical: "/" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    images: ogImages("home", "Ahmad Raza (MrReal) – Full Stack Developer & Designer"),
    type: "profile",
    url: site.url,
    siteName: "Ahmad Raza (MrReal)",
    title: site.title,
    description: site.description,
    locale: "en_US",
    firstName: "Ahmad",
    lastName: "Raza",
    username: "MrReal",
  },
  twitter: {
    images: ogImages("home", "Ahmad Raza (MrReal) – Full Stack Developer & Designer"),
    card: "summary_large_image",
    title: site.title,
    description: site.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5fc" },
    { media: "(prefers-color-scheme: dark)", color: "#08090f" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serifItalic.variable} ${nameFont.variable} ${pixelFont.variable} ${comicFont.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* GA4 consent defaults (all denied) + config; must run before gtag.js */}
        <script id="ga-init" dangerouslySetInnerHTML={{ __html: gaInitScript }} />
      </head>
      <body>
        <Intro />
        <a href="#main" className="skip-link">Skip to content</a>
        <Providers>{children}</Providers>
        {/* own Suspense boundaries so hydration is split into short, yielding tasks */}
        <Suspense fallback={null}><DncFloat /></Suspense>
        <Suspense fallback={null}><SiteFooter /></Suspense>
        <Suspense fallback={null}><Chrome /></Suspense>
        <Analytics />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: ldJson([personNode(), orgNode(), websiteNode()]) }}
        />
      </body>
    </html>
  );
}
