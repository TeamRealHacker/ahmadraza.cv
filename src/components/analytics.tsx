"use client";

import Script from "next/script";
import { GA_ID } from "@/lib/analytics";

/**
 * Loads gtag.js after hydration. Consent defaults and the config call live in
 * <head> (see lib/analytics), so nothing is stored until the visitor accepts
 * the cookie banner. Client-side route changes are reported by GA4's own
 * history-change page views (enhanced measurement), not by this component.
 */
export function Analytics() {
  return <Script id="gtag-js" src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />;
}
