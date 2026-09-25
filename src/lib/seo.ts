// Single source of truth for the site's canonical domain — every metadata
// export, the sitemap, robots.txt and every JSON-LD block reads from here
// instead of hardcoding a URL. Right now there's no purchased domain yet
// (see docs/PROJECT_PLAN.md — Google sign-in is waiting on the same thing),
// so this falls back to a placeholder; once the real domain exists, set
// NEXT_PUBLIC_SITE_URL in the environment (Vercel project settings, or
// .env.local for local runs) and every URL in the app updates from one
// place — no more hunting through pages for a hardcoded domain.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com").replace(/\/$/, "");

export const SITE_NAME = "TypeGenius";

export const SITE_DESCRIPTION =
  "TypeGenius is a fast, free typing test with WPM, accuracy, net speed, practice drills, benchmarks, custom tests, arcade games and certification.";

/** Absolute URL for a site-relative path (`"/test"` -> `"https://…/test"`). */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
