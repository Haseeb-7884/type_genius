// Browser side of the first-party visit statistics. Cookieless: nothing is
// stored on the visitor's device except an optional opt-out flag. Browsers
// that send Do Not Track or Global Privacy Control are never counted, and the
// admin can switch counting off for their own browser (Analytics page).

export const NO_TRACK_KEY = "tg_no_track";

type Kind = "pageview" | "test_complete" | "sign_up";

function optedOut(): boolean {
  if (typeof window === "undefined") return true;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (navigator.doNotTrack === "1" || nav.globalPrivacyControl === true) return true;
  try {
    return window.localStorage.getItem(NO_TRACK_KEY) === "1";
  } catch {
    return false;
  }
}

/** A real page, not Next's 404 (the default 404 page sets a title that starts with "404"). */
function isNotFoundPage(): boolean {
  return document.title.startsWith("404");
}

function post(body: Record<string, string | number>): void {
  const json = JSON.stringify(body);
  try {
    if (typeof navigator.sendBeacon === "function") {
      if (navigator.sendBeacon("/api/collect", new Blob([json], { type: "application/json" }))) return;
    }
  } catch {
    // fall through to fetch
  }
  try {
    void fetch("/api/collect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: json,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // statistics must never break the page
  }
}

export function sendPageview(pathname: string, firstLoad: boolean): void {
  if (optedOut() || isNotFoundPage()) return;
  let utm = "";
  if (firstLoad) {
    try {
      utm = new URLSearchParams(window.location.search).get("utm_source") ?? "";
    } catch {
      utm = "";
    }
  }
  post({
    k: "pageview" satisfies Kind,
    p: pathname,
    r: firstLoad ? document.referrer : "",
    u: utm,
    // 1 = a click inside the site (not the start of a visit)
    i: firstLoad ? 0 : 1,
    t: navigator.maxTouchPoints > 1 ? 1 : 0,
  });
}

export function sendConversion(kind: "test_complete" | "sign_up"): void {
  if (optedOut()) return;
  post({ k: kind, p: window.location.pathname, r: "", u: "", i: 1, t: navigator.maxTouchPoints > 1 ? 1 : 0 });
}
