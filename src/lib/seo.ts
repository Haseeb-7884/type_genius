import type { Metadata } from "next";

// Single source of truth for the site's canonical domain — every metadata
// export, the sitemap, robots.txt and every JSON-LD block reads from here
// instead of hardcoding a URL. Defaults to the production domain so a
// missing env var can never leak a placeholder host into canonicals or the
// sitemap; set NEXT_PUBLIC_SITE_URL (Vercel -> Settings -> Environment
// Variables) only if the domain ever changes, or to point a preview at its
// own URL.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://typegenius.app").replace(/\/$/, "");

export const SITE_NAME = "TypeGenius";

/**
 * Top-level URL segments that are private (signed-in app, admin, auth flow,
 * API). robots.txt disallows them and the sitemap never lists them. A new
 * private area goes here once and both stay in step.
 */
export const PRIVATE_SEGMENTS = ["dashboard", "admin", "auth", "api"];

export const SITE_DESCRIPTION =
  "TypeGenius is a fast, free typing test with WPM, accuracy, net speed, practice drills, benchmarks, custom tests, arcade games and certification.";

/** 1200x630 share image (public/og-default.jpg), used by every page's Open Graph / Twitter card. */
export const OG_IMAGE = {
  url: "/og-default.jpg",
  width: 1200,
  height: 630,
  alt: "TypeGenius: free typing test, practice, games and certificates",
};

/** Absolute URL for a site-relative path (`"/test"` -> `"https://…/test"`). */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

interface PageMetadataOptions {
  /** Page title. The root layout's template appends " | TypeGenius". */
  title: string;
  /** About 150 characters; shown under the title in search results. */
  description: string;
  /** Site-relative canonical path, e.g. "/test". */
  path: string;
  /** Use the title exactly as written (no template suffix). Home only. */
  absoluteTitle?: boolean;
  /** Keep the page out of search results (personal / utility pages). */
  noindex?: boolean;
}

/**
 * One call per page so title, description, canonical, Open Graph and Twitter
 * card always agree. Next.js replaces (does not merge) the whole openGraph /
 * twitter object when a page sets one, so a page that only set a title used
 * to inherit the homepage's og:url and og:title — setting all of it here
 * fixes that for every page that uses this helper.
 */
export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  noindex = false,
}: PageMetadataOptions): Metadata {
  const shareTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url: path,
      title: shareTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [OG_IMAGE.url],
    },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
  };
}

/** schema.org BreadcrumbList for a trail like Home > Typing Test > 1 Minute. */
export function breadcrumbJsonLd(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
