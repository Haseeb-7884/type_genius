import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { PostCard } from "@/components/blog/post-card";
import { Markdown, excerptFrom, extractHeadings, plainText } from "@/lib/blog/markdown";
import { getPublishedPost, getRelatedPosts, listPublishedSlugs } from "@/lib/blog/queries";
import { categoryPath, formatPostDate, postPath } from "@/lib/blog/format";
import { slugify } from "@/lib/blog/slug";
import { OG_IMAGE, SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/seo";
import { optimizeImageUrl } from "@/lib/cloudinary/media";
import "@/components/blog/blog.css";

// Each article is built once and refreshed in the background every five
// minutes. Publishing or editing in the admin also refreshes it immediately.
export const revalidate = 300;
export const dynamicParams = true;

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return (await listPublishedSlugs()).map((p) => ({ slug: p.slug }));
}

function absoluteImage(url: string): string {
  return url.startsWith("/") ? absoluteUrl(url) : url;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Article not found", robots: { index: false, follow: false } };

  const title = post.seoTitle?.trim() || post.title;
  const description = post.seoDescription?.trim() || post.excerpt.trim() || excerptFrom(post.body, 155);
  const path = postPath(post.slug);
  const image = post.coverImageUrl
    ? {
        url: absoluteImage(optimizeImageUrl(post.coverImageUrl, { width: 1200, height: 630, jpeg: true })),
        width: 1200,
        height: 630,
        alt: post.coverImageAlt || post.title,
      }
    : OG_IMAGE;

  return {
    title,
    description,
    alternates: { canonical: path },
    ...(post.noindex ? { robots: { index: false, follow: true } } : {}),
    authors: [{ name: post.authorName }],
    keywords: post.tags.length ? post.tags : undefined,
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      url: path,
      title: `${title} | ${SITE_NAME}`,
      description,
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt,
      authors: [post.authorName],
      tags: post.tags.length ? post.tags : undefined,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [image.url],
    },
  };
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const related = await getRelatedPosts(post, 3);
  const faqs = post.faqs;
  const headings = extractHeadings(post.body);
  const categorySlug = slugify(post.category) || "general";
  const path = postPath(post.slug);
  const description = post.seoDescription?.trim() || post.excerpt.trim() || excerptFrom(post.body, 155);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title.slice(0, 110),
    description,
    image: [post.coverImageUrl ? absoluteImage(optimizeImageUrl(post.coverImageUrl, { width: 1200, jpeg: true })) : absoluteUrl(OG_IMAGE.url)],
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { "@type": "Organization", name: post.authorName, url: SITE_URL },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: absoluteUrl("/icons/icon-512.png") },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(path) },
    articleSection: post.category,
    wordCount: plainText(post.body).split(/\s+/).filter(Boolean).length,
    ...(post.tags.length ? { keywords: post.tags.join(", ") } : {}),
  };

  const faqJsonLd = faqs.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      }
    : null;

  return (
    <>
      <Breadcrumbs
        trail={[
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: post.title, path },
        ]}
      />
      <JsonLd data={articleJsonLd} />
      {faqJsonLd && <JsonLd data={faqJsonLd} />}

      <article className={`wrap bl-post${headings.length >= 3 ? " bl-post--toc" : ""}`}>
        <header className="bl-post-head">
          <Link href={categoryPath(categorySlug)} className="bl-pill">
            {post.category}
          </Link>
          <h1 className="bl-post-title">{post.title}</h1>
          {post.excerpt && <p className="bl-lead">{post.excerpt}</p>}
          <p className="bl-meta">
            <span>By {post.authorName}</span>
            <span aria-hidden>·</span>
            <time dateTime={post.publishedAt ?? undefined}>{formatPostDate(post.publishedAt)}</time>
            <span aria-hidden>·</span>
            <span>{post.readingMinutes} min read</span>
          </p>
        </header>

        {post.coverImageUrl && (
          <figure className="bl-cover">
            {/* eslint-disable-next-line @next/next/no-img-element -- cover URLs are arbitrary and set by the admin */}
            <img src={optimizeImageUrl(post.coverImageUrl, { width: 1600 })} alt={post.coverImageAlt ?? ""} fetchPriority="high" decoding="async" />
          </figure>
        )}

        <div className="bl-post-grid">
          {headings.length >= 3 && (
            <nav className="bl-toc" aria-label="On this page">
              <p className="bl-toc-title">On this page</p>
              <ol>
                {headings.map((h) => (
                  <li key={h.id} className={h.level === 3 ? "bl-toc-sub" : undefined}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          <div className="bl-post-main">
            {post.quickAnswer.trim() && (
              <aside className="bl-quick" aria-label="Quick answer">
                <p className="bl-quick-label">Quick answer</p>
                <p>{post.quickAnswer.trim()}</p>
              </aside>
            )}

            <div className="bl-prose">
              <Markdown source={post.body} />
            </div>

            {post.downloadUrl && (
              <p className="bl-download-row">
                <a className="tg-btn tg-btn-primary" href={post.downloadUrl} target="_blank" rel="noopener noreferrer">
                  Download {post.downloadName?.trim() || "the file"}
                </a>
              </p>
            )}

            {faqs.length > 0 && (
              <section className="bl-faq" aria-labelledby="bl-faq-title">
                <h2 id="bl-faq-title">Frequently asked questions</h2>
                {faqs.map((f) => (
                  <details key={f.question}>
                    <summary>{f.question}</summary>
                    <p>{f.answer}</p>
                  </details>
                ))}
              </section>
            )}

            {post.tags.length > 0 && (
              <ul className="bl-tags" aria-label="Tags">
                {post.tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}

            <aside className="bl-cta" aria-label="Try TypeGenius">
              <h2>Check your typing speed</h2>
              <p>Take the free one-minute test and see your WPM and accuracy. No sign-up needed.</p>
              <Link href="/test" className="tg-btn tg-btn-primary">
                Start typing test
              </Link>
            </aside>
          </div>
        </div>

        {related.length > 0 && (
          <section className="bl-related" aria-labelledby="bl-related-title">
            <h2 id="bl-related-title">Keep reading</h2>
            <div className="bl-grid">
              {related.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          </section>
        )}
      </article>
    </>
  );
}
