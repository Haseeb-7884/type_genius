import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { PostCard } from "@/components/blog/post-card";
import { listCategories, listPublishedPosts } from "@/lib/blog/queries";
import { categoryPath, postPath } from "@/lib/blog/format";
import { SITE_NAME, absoluteUrl, pageMetadata } from "@/lib/seo";
import "@/components/blog/blog.css";

const TITLE = "Typing Blog: Tips, Guides and Practice Ideas";
const DESCRIPTION =
  "Practical typing guides from TypeGenius: how to type faster, practice routines, touch typing tips and product updates. Free and written for every level.";

export const metadata: Metadata = {
  ...pageMetadata({ title: TITLE, description: DESCRIPTION, path: "/blog" }),
  alternates: {
    canonical: "/blog",
    types: { "application/rss+xml": [{ url: "/blog/rss.xml", title: `${SITE_NAME} blog` }] },
  },
};

// Published posts appear here within five minutes of pressing Publish in the
// admin (which also refreshes this page straight away).
export const revalidate = 300;

export default async function BlogIndexPage() {
  const [posts, categories] = await Promise.all([listPublishedPosts(), listCategories()]);

  const listJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: TITLE,
    url: absoluteUrl("/blog"),
    description: DESCRIPTION,
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
    hasPart: posts.slice(0, 20).map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: absoluteUrl(postPath(p.slug)),
      datePublished: p.publishedAt,
    })),
  };

  return (
    <>
      <Breadcrumbs
        trail={[
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ]}
      />
      <JsonLd data={listJsonLd} />

      <div className="wrap bl-page">
        <header className="bl-hero">
          <p className="bl-eyebrow">The TypeGenius blog</p>
          <h1 className="bl-title">Typing tips, guides and practice ideas</h1>
          <p className="bl-lead">
            Short, practical articles on typing faster, building accuracy and getting the most from your practice.
          </p>
        </header>

        {categories.length > 1 && (
          <nav className="bl-chips" aria-label="Blog categories">
            <span className="bl-chip" aria-current="page">
              All posts
            </span>
            {categories.map((c) => (
              <Link key={c.slug} href={categoryPath(c.slug)} className="bl-chip">
                {c.name} <span className="bl-chip-count">{c.count}</span>
              </Link>
            ))}
          </nav>
        )}

        {posts.length === 0 ? (
          <div className="bl-empty">
            <h2>New articles are on the way</h2>
            <p>Until then, try the free typing test or read a guide.</p>
            <p>
              <Link href="/test" className="tg-btn tg-btn-primary">
                Take a typing test
              </Link>{" "}
              <Link href="/how-to-type-faster" className="tg-btn tg-btn-secondary">
                How to type faster
              </Link>
            </p>
          </div>
        ) : (
          <div className="bl-grid">
            {posts.map((post, i) => (
              <PostCard key={post.id} post={post} priority={i < 2} />
            ))}
          </div>
        )}

        <p className="bl-rss">
          <a href="/blog/rss.xml">RSS feed</a>
        </p>
      </div>
    </>
  );
}
