import { sendConversion } from "@/lib/tracking/client";

// Google Analytics 4 is optional: it only does anything when
// NEXT_PUBLIC_GA_MEASUREMENT_ID (Vercel -> Settings -> Environment
// Variables) is set to a "G-XXXXXXXXXX" ID, and then only after the visitor
// accepts the banner (components/analytics/google-analytics.tsx). Vercel Web
// Analytics and Speed Insights are separate and cookieless.

const raw = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

/** The GA4 measurement ID, or undefined when unset / malformed (it ends up inside an inline script, so it is validated). */
export const GA_MEASUREMENT_ID: string | undefined = raw && /^G-[A-Z0-9]{4,20}$/.test(raw) ? raw : undefined;

/** localStorage key holding the visitor's choice: "granted" or "denied". */
export const CONSENT_KEY = "tg_analytics_consent";

/** Fired on window whenever the choice changes, so the banner and loader react in this tab too. */
export const CONSENT_EVENT = "tg-consent";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Sends a GA4 event (a no-op unless Google Analytics was enabled and accepted)
 * and, for the two conversions the admin Analytics page shows (test_complete,
 * sign_up), also counts it in the site's own cookieless statistics. Never pass
 * personal data.
 */
export function trackEvent(name: string, params?: Record<string, string | number | boolean>): void {
  if (typeof window === "undefined") return;
  if (name === "test_complete" || name === "sign_up") sendConversion(name);
  if (typeof window.gtag !== "function") return;
  window.gtag("event", name, params);
}
