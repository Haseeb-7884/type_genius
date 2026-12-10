import type { MetadataRoute } from "next";
import { NAV_ITEMS } from "@/lib/nav";
import { GAMES_CATALOG } from "@/lib/games/catalog";
import { CONTENT_PATHS } from "@/lib/seo-pages";
import { absoluteUrl } from "@/lib/seo";

// Next.js file convention — this renders at /sitemap.xml automatically.
// Generated from the same NAV_ITEMS list the header/nav renders from, the
// same GAMES_CATALOG the Arcade hub filters on, and the SEO content pages
// in lib/seo-pages.ts, rather than a hand-kept URL list, so a new page is
// indexable the moment it ships.
//
// lastModified is a fixed date, bump it when a page's content really
// changes. A "now" timestamp on every build tells Google every page changed
// every time, and it learns to ignore the field.
const LAST_UPDATED = new Date("2026-12-10");

// Personal / utility pages with a noindex tag: no business in the sitemap.
const NOT_INDEXED = new Set(["/history", "/settings"]);

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: LAST_UPDATED, changeFrequency: "weekly", priority: 1 },
    ...NAV_ITEMS.filter((item) => !NOT_INDEXED.has(item.href)).map((item) => ({
      url: absoluteUrl(item.href),
      lastModified: LAST_UPDATED,
      changeFrequency: "weekly" as const,
      priority: item.href === "/test" ? 0.9 : 0.7,
    })),
    { url: absoluteUrl("/verify"), lastModified: LAST_UPDATED, changeFrequency: "monthly", priority: 0.5 },
  ];

  const contentRoutes: MetadataRoute.Sitemap = CONTENT_PATHS.map((c) => ({
    url: absoluteUrl(c.path),
    lastModified: LAST_UPDATED,
    changeFrequency: "monthly" as const,
    priority: c.priority,
  }));

  // Only implemented games get a real page (see (site)/games/[key]/page.tsx's
  // notFound() fallback) — an unimplemented one would 404, so it has no
  // business in the sitemap.
  const gameRoutes: MetadataRoute.Sitemap = GAMES_CATALOG.filter((g) => g.implemented).map((g) => ({
    url: absoluteUrl(`/games/${g.key}`),
    lastModified: LAST_UPDATED,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...contentRoutes, ...gameRoutes];
}
