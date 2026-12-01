/**
 * Google Analytics 4 with Consent Mode v2.
 *
 * `gaInitScript` runs in <head> before gtag.js loads: it sets every consent
 * type to "denied" by default, restores "granted" for analytics only if this
 * browser already pressed Accept on the cookie banner, then configures GA4
 * GA4 sends the first page_view itself, and its enhanced measurement
 * ("page changes based on browser history events", on for this stream) sends
 * a page_view for every client-side route change — verified on production
 * (2026-12-02). Sending them manually as well doubled every route change.
 */
export const GA_ID = "G-XGSKZQ95WE";
export const CONSENT_KEY = "ar_cookie_consent";

export const gaInitScript = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;
gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',functionality_storage:'denied',personalization_storage:'denied',security_storage:'granted',wait_for_update:500});
try{if(localStorage.getItem('${CONSENT_KEY}')==='accepted'){gtag('consent','update',{analytics_storage:'granted'});}}catch(e){}
gtag('js',new Date());
gtag('config','${GA_ID}');`;

type Gtag = (...args: unknown[]) => void;

export function gtag(...args: unknown[]) {
  if (typeof window === "undefined") return;
  const g = (window as unknown as { gtag?: Gtag }).gtag;
  if (typeof g === "function") g(...args);
}

/** Called by the cookie banner. Only analytics_storage ever becomes granted; ads stay denied. */
export function setAnalyticsConsent(granted: boolean) {
  gtag("consent", "update", { analytics_storage: granted ? "granted" : "denied" });
}
