import type { MetadataRoute } from "next";
import { PRIVATE_SEGMENTS, SITE_URL } from "@/lib/seo";

// Next.js file convention — renders at /robots.txt automatically. Mirrors
// the noindex set directly on admin/layout.tsx and dashboard/layout.tsx:
// those two already tell crawlers not to index via <meta robots>, this is
// the matching disallow so they don't even get crawled in the first place.
// /auth covers the sign-in/sign-up/callback flow, which is not content.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_SEGMENTS.map((segment) => `/${segment}`),
      },
    ],
    // The blog has its own database-driven sitemap (new posts show up without a rebuild).
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/blog/sitemap.xml`],
  };
}
