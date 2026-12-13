import type { MetadataRoute } from "next";
import { NAV_ITEMS } from "@/lib/nav";
import { GAMES_CATALOG } from "@/lib/games/catalog";
import { CONTENT_PATHS, GUIDES } from "@/lib/seo-pages";
import { absoluteUrl } from "@/lib/seo";
import { discoverPublicRoutes } from "@/lib/sitemap-routes";

// Next.js file convention — this renders at /sitemap.xml automatically.
//
// New pages need no edit here: every page.tsx under src/app is discovered at
// build time (lib/sitemap-routes.ts). To keep a page out of Google set
// `noindex: true` in its pageMetadata(). Pages with a dynamic segment get
// their URLs from data: typing-test durations (lib/seo-pages.ts) and games
// (lib/games/catalog.ts). The curated lists below (nav, guides, content)
// stay as the source of priorities and a safety net: discovery only adds.
//
// lastModified is a fixed date, bump it when a page's content really
// changes. A "now" timestamp on every build tells Google every page changed
// every time, and it learns to ignore the field.
const LAST_UPDATED = new Date("2026-12-10");

// Static at build time (it reads src/app), regenerated on every deploy.
export const dynamic = "force-static";

// Priority for pages found by discovery. Everything else gets the default.
const DISCOVERED_PRIORITY: Record<string, number> = {
  "/": 1,
  "/test": 0.9,
  "/blog": 0.7,
  ...Object.fromEntries(GUIDES.map((g) => [g.href, g.priority])),
};
const DEFAULT_PRIORITY = 0.6;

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

  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const entry of [...staticRoutes, ...contentRoutes, ...gameRoutes]) entries.set(entry.url, entry);

  // Anything under src/app that the curated lists above do not already cover.
  for (const route of discoverPublicRoutes()) {
    const url = absoluteUrl(route.path);
    if (entries.has(url) || NOT_INDEXED.has(route.path)) continue;
    entries.set(url, {
      url,
      ...(route.lastModified ? { lastModified: route.lastModified } : {}),
      changeFrequency: "monthly",
      priority: DISCOVERED_PRIORITY[route.path] ?? DEFAULT_PRIORITY,
    });
  }

  return [...entries.values()];
}
