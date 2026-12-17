"use client";

import { useEffect, useState } from "react";
import { CONSENT_KEY, setAnalyticsConsent } from "@/lib/analytics";
import { whenEngaged } from "@/lib/when-engaged";

export const COOKIE_CONSENT_KEY = CONSENT_KEY;
export const COOKIE_CONSENT_EVENT = "ar:cookie-consent";

export type CookieConsentValue = "accepted" | "declined";

export function readCookieConsent(): CookieConsentValue | null {
  try {
    const value = localStorage.getItem(COOKIE_CONSENT_KEY);
    return value === "accepted" || value === "declined" ? value : null;
  } catch {
    return null;
  }
}

function choose(value: CookieConsentValue, setVisible: (v: boolean) => void) {
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, value);
  } catch {}
  /* Google Consent Mode v2: analytics cookies only after Accept */
  setAnalyticsConsent(value === "accepted");
  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: value }));
  setVisible(false);
}

/**
 * Honest cookie banner: this site sets no tracking or ad cookies at all.
 * Visits are counted cookielessly (a salted daily hash, see /api/visitors), so
 * the choice here does not affect the footer counter. What it does control is
 * Google Analytics: Consent Mode v2 keeps analytics_storage "denied" (no GA
 * cookies) until Accept; Decline keeps it denied. Ads storage is never granted.
 * Other cookies: anonymous reactions and the owner's sessions (/admin, /space).
 */
export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (readCookieConsent()) return;
    /* shown shortly after the visitor first scrolls, taps or types, never on
       arrival: the hero gets the first look, and the banner can never become
       the page's Largest Contentful Paint (it was, on mobile, at ~7 s) */
    let timer = 0;
    const cancel = whenEngaged(() => { timer = window.setTimeout(() => setVisible(true), 700); }, 0, true);
    return () => { cancel(); window.clearTimeout(timer); };
  }, []);

  if (!visible) return null;

  return (
    <div role="dialog" aria-label="Cookie consent" aria-live="polite" className="cookie-banner">
      <p className="cookie-banner-text">
        Accept to let Google Analytics set cookies so I can see which pages people read.
        Decline and analytics stay cookieless. No ads, ever.
      </p>
      <div className="cookie-banner-actions">
        <button type="button" className="cookie-banner-accept" onClick={() => choose("accepted", setVisible)}>
          Accept
        </button>
        <button type="button" className="cookie-banner-decline" onClick={() => choose("declined", setVisible)}>
          Decline
        </button>
      </div>
    </div>
  );
}
