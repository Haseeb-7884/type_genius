import type { MetadataRoute } from "next";
import { NAV_ITEMS } from "@/lib/nav";
import { GAMES_CATALOG } from "@/lib/games/catalog";
import { absoluteUrl } from "@/lib/seo";

// Next.js file convention — this renders at /sitemap.xml automatically.
// Generated from the same NAV_ITEMS list the header/nav renders from and
// the same GAMES_CATALOG the Arcade hub filters on, rather than a hand-kept
// URL list, so a new nav link or a newly-shipped game is indexable the
// moment it ships instead of needing someone to remember to update this
// file too.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    ...NAV_ITEMS.map((item) => ({
      url: absoluteUrl(item.href),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: item.href === "/test" ? 0.9 : 0.7,
    })),
    { url: absoluteUrl("/verify"), lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  // Only implemented games get a real page (see (site)/games/[key]/page.tsx's
  // notFound() fallback) — an unimplemented one would 404, so it has no
  // business in the sitemap.
  const gameRoutes: MetadataRoute.Sitemap = GAMES_CATALOG.filter((g) => g.implemented).map((g) => ({
    url: absoluteUrl(`/games/${g.key}`),
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...gameRoutes];
}
