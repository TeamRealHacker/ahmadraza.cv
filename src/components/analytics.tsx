"use client";

import { useEffect } from "react";
import { GA_ID } from "@/lib/analytics";
import { whenEngaged } from "@/lib/when-engaged";

/**
 * Loads gtag.js off the critical path: on the visitor's first interaction
 * (pointer, key, scroll, touch) or ~6 s after the page has loaded, whichever
 * comes first. gtag.js is ~150 KB of script with long tasks of its own, so it
 * no longer competes with hydration or the first paint. Consent defaults and
 * the config call live in <head> (see lib/analytics) and queue in dataLayer
 * until the script arrives, so the first page_view still fires once it does.
 * Client-side route changes are reported by GA4's own history-change page
 * views (enhanced measurement), not by this component.
 */
export function Analytics() {
  useEffect(() => whenEngaged(() => {
    if (document.getElementById("gtag-js")) return;
    const s = document.createElement("script");
    s.async = true;
    s.id = "gtag-js";
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(s);
  }, 6000), []);
  return null;
}
