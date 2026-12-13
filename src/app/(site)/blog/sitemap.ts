import type { MetadataRoute } from "next";
import { listCategories, listPublishedSlugs } from "@/lib/blog/queries";
import { categoryPath, postPath } from "@/lib/blog/format";
import { absoluteUrl } from "@/lib/seo";

// /blog/sitemap.xml: every published post and every category that has one.
// Read from the database, so a new post is listed within the hour (publishing
// in the admin refreshes it straight away). The main /sitemap.xml stays
// build-time static and lists /blog itself. robots.txt points at both.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories] = await Promise.all([listPublishedSlugs(), listCategories()]);
  return [
    ...posts.map((p) => ({
      url: absoluteUrl(postPath(p.slug)),
      lastModified: new Date(p.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...categories.map((c) => ({
      url: absoluteUrl(categoryPath(c.slug)),
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
  ];
}
