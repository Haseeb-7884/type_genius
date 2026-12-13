import { listPublishedPosts } from "@/lib/blog/queries";
import { postPath } from "@/lib/blog/format";
import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from "@/lib/seo";

// RSS 2.0 feed of the latest published posts at /blog/rss.xml. Refreshed hourly.
export const revalidate = 3600;

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const posts = await listPublishedPosts({ limit: 30 });
  const last = posts[0]?.updatedAt ?? new Date().toISOString();

  const items = posts
    .map((p) => {
      const url = absoluteUrl(postPath(p.slug));
      return [
        "    <item>",
        `      <title>${esc(p.title)}</title>`,
        `      <link>${esc(url)}</link>`,
        `      <guid isPermaLink="true">${esc(url)}</guid>`,
        p.publishedAt ? `      <pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>` : "",
        `      <category>${esc(p.category)}</category>`,
        p.excerpt ? `      <description>${esc(p.excerpt)}</description>` : "",
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(`${SITE_NAME} blog`)}</title>
    <link>${esc(absoluteUrl("/blog"))}</link>
    <description>${esc(SITE_DESCRIPTION)}</description>
    <language>en</language>
    <lastBuildDate>${new Date(last).toUTCString()}</lastBuildDate>
    <atom:link href="${esc(absoluteUrl("/blog/rss.xml"))}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
