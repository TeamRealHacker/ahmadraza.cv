import type { NextConfig } from "next";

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
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "X-Frame-Options", value: "DENY" },
    ];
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
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/space",
        headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/api/space/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/vault",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/vault/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
