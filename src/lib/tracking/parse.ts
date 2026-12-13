// Pure helpers for the first-party visit statistics (/api/collect). No I/O
// here, so every rule can be tested with plain strings.

export type DeviceType = "desktop" | "mobile" | "tablet";
export type Channel = "Direct" | "Google" | "Bing" | "Other search" | "Social" | "Referral" | "Internal";

export const EVENT_KINDS = ["pageview", "test_complete", "sign_up"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export function isEventKind(value: unknown): value is EventKind {
  return typeof value === "string" && (EVENT_KINDS as readonly string[]).includes(value);
}

// ─── Bots ───────────────────────────────────────────────────────────────

const BOT_RE =
  /bot\b|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|python-requests|python-urllib|aiohttp|curl\/|wget|httpclient|okhttp|go-http|java\/|libwww|scrapy|node-fetch|axios|postman|preview|validator|archive|semrush|ahrefs|mj12|dotbot|petalbot|yandex(?!browser)/i;

/** True for crawlers, monitors and scripts, which should not count as visitors. */
export function isBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return true;
  return BOT_RE.test(userAgent);
}

// ─── Device, browser, operating system ──────────────────────────────────

export interface ParsedUserAgent {
  device: DeviceType;
  browser: string;
  os: string;
}

/**
 * Reads a User-Agent string. `touch` is true when the browser reported more
 * than one touch point: iPadOS pretends to be a Mac, so that is the only way
 * to tell an iPad from a laptop. `mobileHint` is the Sec-CH-UA-Mobile header.
 */
export function parseUserAgent(ua: string, touch = false, mobileHint: string | null = null): ParsedUserAgent {
  const s = ua || "";

  let os = "Other";
  if (/Windows Phone/i.test(s)) os = "Windows Phone";
  else if (/Windows NT/i.test(s)) os = "Windows";
  else if (/Android/i.test(s)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(s)) os = "iOS";
  else if (/Macintosh|Mac OS X/i.test(s)) os = touch ? "iOS" : "macOS";
  else if (/CrOS/i.test(s)) os = "ChromeOS";
  else if (/Linux|X11/i.test(s)) os = "Linux";

  let browser = "Other";
  if (/FBAN|FBAV|Instagram|Line\/|MicroMessenger|Snapchat/i.test(s)) browser = "In-app browser";
  else if (/Edg(?:e|A|iOS)?\//i.test(s)) browser = "Edge";
  else if (/OPR\/|Opera|OPT\//i.test(s)) browser = "Opera";
  else if (/SamsungBrowser/i.test(s)) browser = "Samsung Internet";
  else if (/UCBrowser/i.test(s)) browser = "UC Browser";
  else if (/Firefox|FxiOS/i.test(s)) browser = "Firefox";
  else if (/Chrome|CriOS|Chromium/i.test(s)) browser = "Chrome";
  else if (/Safari/i.test(s) && /Version\//i.test(s)) browser = "Safari";

  let device: DeviceType = "desktop";
  const isTablet =
    /iPad|Tablet|PlayBook|Silk|Kindle/i.test(s) ||
    (/Android/i.test(s) && !/Mobile/i.test(s)) ||
    (/Macintosh/i.test(s) && touch);
  const isMobile = /Mobi|iPhone|iPod|Windows Phone|BlackBerry|Opera Mini/i.test(s) || mobileHint === "?1";
  if (isTablet) device = "tablet";
  else if (isMobile) device = "mobile";

  return { device, browser, os };
}

// ─── Where the visit came from ──────────────────────────────────────────

function normalizeHost(host: string): string {
  let h = host.toLowerCase().replace(/^www\./, "");
  if (/^google\.[a-z.]+$/.test(h)) h = "google.com";
  return h.slice(0, 80);
}

const SEARCH_HOSTS: [RegExp, Channel][] = [
  [/(^|\.)google\.[a-z.]+$/, "Google"],
  [/^com\.google\.android\.googlequicksearchbox$/, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)(duckduckgo\.com|yahoo\.[a-z.]+|yandex\.[a-z.]+|baidu\.com|ecosia\.org|search\.brave\.com|ask\.com|startpage\.com|qwant\.com|naver\.com)$/, "Other search"],
];

const SOCIAL_HOSTS =
  /(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|t\.co|twitter\.com|x\.com|reddit\.com|redd\.it|linkedin\.com|lnkd\.in|youtube\.com|youtu\.be|whatsapp\.com|wa\.me|t\.me|telegram\.org|pinterest\.[a-z.]+|tiktok\.com|quora\.com|news\.ycombinator\.com|discord\.com|medium\.com)$/;

const SOCIAL_NAMES =
  /^(facebook|fb|instagram|ig|twitter|x|reddit|linkedin|youtube|whatsapp|telegram|pinterest|tiktok|quora|hackernews|discord|medium)$/;

function channelForHost(host: string): Channel {
  for (const [re, channel] of SEARCH_HOSTS) if (re.test(host)) return channel;
  if (SOCIAL_HOSTS.test(host)) return "Social";
  return "Referral";
}

/** utm_source values are tidied to a short lowercase word so they cannot carry anything personal. */
export function cleanUtmSource(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9._-]{0,39}$/.test(v) ? v : null;
}

/**
 * Turns the page's referrer (and an optional ?utm_source=) into a channel and
 * a short host name. A referrer on our own host means the click happened
 * inside the site, so it is "Internal", not a new visit.
 */
export function classifyReferrer(
  referrer: unknown,
  utmSource: unknown,
  ownHost: string
): { channel: Channel; host: string | null } {
  const utm = cleanUtmSource(utmSource);
  if (utm) {
    const channel: Channel =
      utm === "google" ? "Google" : utm === "bing" ? "Bing" : SOCIAL_NAMES.test(utm) ? "Social" : channelForHost(utm);
    return { channel, host: utm };
  }

  if (typeof referrer !== "string" || referrer.trim() === "") return { channel: "Direct", host: null };

  let host: string;
  try {
    const url = new URL(referrer.slice(0, 500));
    host = url.hostname;
  } catch {
    return { channel: "Direct", host: null };
  }
  if (!host) return { channel: "Direct", host: null };

  const own = ownHost.toLowerCase().replace(/^www\./, "");
  const clean = normalizeHost(host);
  if (clean === own || clean.endsWith(`.${own}`)) return { channel: "Internal", host: null };

  return { channel: channelForHost(host.toLowerCase()), host: clean };
}

// ─── Paths ──────────────────────────────────────────────────────────────

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

/**
 * Cleans a page path for storage. Returns null for anything that should not
 * be counted (admin, API, framework files, junk). Query strings and hashes are
 * dropped; ids and long tokens are folded so one page is one row.
 */
export function cleanPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let p = raw.trim();
  const cut = p.search(/[?#]/);
  if (cut >= 0) p = p.slice(0, cut);
  if (!p.startsWith("/") || p.length > 200) return null;
  if (!/^[A-Za-z0-9\/_\-.~%:]+$/.test(p)) return null;

  p = p.replace(UUID_RE, ":id");
  if (p.length > 1) p = p.replace(/\/+$/, "");
  p = p.replace(/\/{2,}/g, "/");

  const parts = p.split("/").filter(Boolean);
  if (parts.length > 6) return null;
  const first = parts[0] ?? "";
  if (first === "admin" || first === "api" || first === "_next") return null;
  if (first === "verify" && parts.length > 1) return "/verify";

  const folded = parts.map((seg) => (seg.length >= 24 && /\d/.test(seg) ? ":id" : seg));
  const out = "/" + folded.join("/");
  return out.length <= 200 ? out : null;
}

/** First address in an X-Forwarded-For header, or null. */
export function firstForwardedIp(header: string | null | undefined): string | null {
  if (!header) return null;
  const ip = header.split(",")[0]?.trim();
  return ip ? ip.slice(0, 64) : null;
}

/** A two-letter country code from the host's geo header, or null when unknown. */
export function cleanCountry(value: string | null | undefined): string | null {
  if (!value) return null;
  const c = value.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "T1" ? c : null;
}
