"use client";

import Link from "next/link";
import Script from "next/script";
import { useSyncExternalStore } from "react";
import { CONSENT_EVENT, CONSENT_KEY, GA_MEASUREMENT_ID } from "@/lib/analytics";
import "./consent.css";

type Choice = "granted" | "denied" | "unset" | "pending";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CONSENT_EVENT, onChange);
  };
}

function getSnapshot(): Choice {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : "unset";
  } catch {
    return "unset";
  }
}

// Server render and hydration show nothing; the real choice is read right after.
function getServerSnapshot(): Choice {
  return "pending";
}

function saveChoice(value: "granted" | "denied") {
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // Storage blocked: the choice just won't persist across visits.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/**
 * Optional Google Analytics 4 with a consent banner. Renders nothing unless a
 * valid NEXT_PUBLIC_GA_MEASUREMENT_ID is set. gtag.js is only downloaded after
 * the visitor presses Accept (and on later visits while that choice stands),
 * so nothing is sent to Google before consent.
 */
export function GoogleAnalytics() {
  const choice = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (!GA_MEASUREMENT_ID) return null;

  return (
    <>
      {choice === "granted" && (
        <>
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');`}
          </Script>
          <Script
            id="ga-lib"
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
            strategy="afterInteractive"
          />
        </>
      )}

      {choice === "unset" && (
        <div className="cb-banner" role="region" aria-label="Analytics choice">
          <p className="cb-text">
            Can we use Google Analytics to see how TypeGenius is used? It helps us improve the site and
            there are no ads. <Link href="/privacy">Privacy policy</Link>
          </p>
          <div className="cb-actions">
            <button type="button" className="tg-btn tg-btn-secondary" onClick={() => saveChoice("denied")}>
              No thanks
            </button>
            <button type="button" className="tg-btn tg-btn-primary" onClick={() => saveChoice("granted")}>
              Accept
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** Button for the privacy page: forget the stored choice and reload, so the banner (and gtag) start fresh. */
export function AnalyticsChoiceReset() {
  const choice = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (!GA_MEASUREMENT_ID || choice === "pending" || choice === "unset") return null;

  return (
    <p>
      Your current analytics choice: <strong>{choice === "granted" ? "accepted" : "declined"}</strong>.{" "}
      <button
        type="button"
        className="cb-link"
        onClick={() => {
          try {
            window.localStorage.removeItem(CONSENT_KEY);
          } catch {
            // ignore
          }
          window.location.reload();
        }}
      >
        Change my choice
      </button>
    </p>
  );
}
