import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Intro } from "@/components/intro";
import { Providers } from "@/components/providers";
import { themeInitScript } from "@/lib/theme";
import { site } from "@/data/site";
import { ldJson, orgNode, personNode, websiteNode } from "@/lib/schema";
import "./globals.css";
import { ogImages } from "@/lib/seo";

/* Geist, subset to Latin (70 KB → 25 KB). */
const sans = localFont({
  src: "../fonts/geist-latin.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
  preload: false,
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

/* Instrument Serif: upright is preloaded (the h1); italic loads on use. */
const serif = localFont({
  src: "../fonts/instrument-serif.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-instrument",
  display: "swap",
  preload: true,
  fallback: ["Iowan Old Style", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});

const serifItalic = localFont({
  src: "../fonts/instrument-serif-italic.woff2",
  weight: "400",
  style: "italic",
  variable: "--font-instrument-italic",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s — Ahmad Raza` },
  description: site.description,
  applicationName: "Ahmad Raza",
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  keywords: ["Ahmad Raza", "ahmadraza", "MrReal", "RealMrHacker", "Team RealHackers", "TeamRealHackers", "RealHackers", "RealDevs", "developer", "designer", "Faisalabad"],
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
    images: ogImages("home", "Ahmad Raza — developer & designer, MrReal, Team RealHackers"),
    type: "profile",
    url: site.url,
    siteName: "Ahmad Raza",
    title: site.title,
    description: site.description,
    locale: "en_US",
    firstName: "Ahmad",
    lastName: "Raza",
    username: "MrReal",
  },
  twitter: {
    images: ogImages("home", "Ahmad Raza — developer & designer, MrReal, Team RealHackers"),
    card: "summary_large_image",
    title: site.title,
    description: site.description,
    creator: "@MrRealORG",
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
    { media: "(prefers-color-scheme: light)", color: "#f2f0eb" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0e0d" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${serifItalic.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <Intro />
        <a href="#main" className="skip-link">Skip to content</a>
        <SiteHeader />
        <Providers>{children}</Providers>
        <SiteFooter />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: ldJson([personNode(), orgNode(), websiteNode()]) }}
        />
      </body>
    </html>
  );
}
