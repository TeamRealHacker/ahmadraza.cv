import type { NextConfig } from "next";

/**
 * Content-Security-Policy. Static/ISR pages can't carry a per-request nonce
 * (a nonce makes every page dynamic and kills the KV cache), and Next inlines
 * its RSC payload as <script> tags, so scripts are limited to this origin,
 * inline, and Google Tag Manager — no eval, no other hosts. Everything else is
 * locked down: no plugins, no framing, no foreign forms, no <base> hijack.
 * See docs/PERFORMANCE-SECURITY.md before tightening it further.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://challenges.cloudflare.com",
  "frame-src 'self' https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Content-Security-Policy", value: CSP },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=(), fullscreen=(self), autoplay=(self)",
  },
  { key: "X-Frame-Options", value: "DENY" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Allows the sandboxed preview host to load the dev server without origin warnings.
  allowedDevOrigins: ["*.e2b.app"],
  images: {
    /* Cloudflare Workers: every image ships pre-sized as WebP in /public, so
       Next's optimizer (unavailable on Workers) is bypassed. */
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 31536000,
    deviceSizes: [420, 640, 828, 1080, 1280, 1600],
    imageSizes: [64, 128, 256, 384],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  /* Short links (ahmadraza.cv/github …). Permanent (308); excluded from the sitemap.
     /email is a route handler (src/app/email): a mailto: target isn't allowed here. */
  async redirects() {
    const pdf = "/resume/Ahmad-Raza-Resume.pdf";
    return [
      { source: "/github", destination: "https://github.com/MrRealORG", permanent: true },
      { source: "/linkedin", destination: "https://www.linkedin.com/in/ahmadstack/", permanent: true },
      { source: "/youtube", destination: "https://www.youtube.com/@TeamRealHackers", permanent: true },
      { source: "/x", destination: "https://x.com/MrRealORG", permanent: true },
      { source: "/twitter", destination: "https://x.com/MrRealORG", permanent: true },
      { source: "/resume.pdf", destination: pdf, permanent: true },
      { source: "/cv", destination: pdf, permanent: true },
      { source: "/cv.pdf", destination: pdf, permanent: true },
      /* the old CV path, linked from earlier shares */
      { source: "/ahmad-raza-cv.pdf", destination: pdf, permanent: true },
    ];
  },
  async headers() {
    const security = SECURITY_HEADERS;
    const noindex = { key: "X-Robots-Tag", value: "noindex, nofollow" };
    return [
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/videos/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/sounds/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/resume/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/:path*",
        headers: security,
      },
      {
        source: "/admin",
        headers: [{ key: "Cache-Control", value: "no-store" }, noindex],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }, noindex],
      },
      {
        source: "/api/:path*",
        headers: [noindex],
      },
      {
        source: "/space",
        headers: [{ key: "Cache-Control", value: "no-store" }, noindex],
      },
      {
        source: "/vault",
        headers: [{ key: "Cache-Control", value: "no-store" }, noindex],
      },
      {
        source: "/vault/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }, noindex],
      },
    ];
  },
};

export default nextConfig;
