import Script from "next/script";
import { GoogleAnalytics } from "./google-analytics";

/**
 * Everything analytics, mounted once in the root layout:
 * - Vercel Web Analytics + Speed Insights: cookieless page views and real-user
 *   Core Web Vitals. These are Vercel's documented plain-script integration
 *   (no npm package needed); the scripts only exist on a Vercel deployment
 *   with the feature switched on (Vercel dashboard -> Analytics / Speed
 *   Insights tab -> Enable). Until then those two URLs return 404 on every
 *   page, so they only load when NEXT_PUBLIC_VERCEL_ANALYTICS=1 is set.
 * - Google Analytics 4: optional, consent-gated (see google-analytics.tsx).
 */
export function SiteAnalytics() {
  const onVercel =
    process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_VERCEL_ANALYTICS === "1";

  return (
    <>
      {onVercel && (
        <>
          <Script id="vercel-analytics-init" strategy="afterInteractive">
            {`window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};`}
          </Script>
          <Script src="/_vercel/insights/script.js" strategy="afterInteractive" defer />
          <Script id="vercel-speed-insights-init" strategy="afterInteractive">
            {`window.si=window.si||function(){(window.siq=window.siq||[]).push(arguments);};`}
          </Script>
          <Script src="/_vercel/speed-insights/script.js" strategy="afterInteractive" defer />
        </>
      )}
      <GoogleAnalytics />
    </>
  );
}
