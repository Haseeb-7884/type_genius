import Link from "next/link";
import type { BlogPost } from "@/lib/blog/types";
import { categoryPath, formatPostDate, postPath } from "@/lib/blog/format";
import { slugify } from "@/lib/blog/slug";
import { optimizeImageUrl } from "@/lib/cloudinary/media";

type CardPost = Pick<
  BlogPost,
  "slug" | "title" | "excerpt" | "coverImageUrl" | "coverImageAlt" | "category" | "publishedAt" | "readingMinutes"
>;

/** One post in the blog grid: cover (or a branded block), category, title, excerpt, date and reading time. */
export function PostCard({ post, priority = false }: { post: CardPost; priority?: boolean }) {
  return (
    <article className="bl-card">
      <Link href={postPath(post.slug)} className="bl-card-cover" tabIndex={-1} aria-hidden>
        {post.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- cover URLs are arbitrary and set by the admin
          <img
            src={optimizeImageUrl(post.coverImageUrl, { width: 720 })}
            alt=""
            loading={priority ? "eager" : "lazy"}
            decoding="async"
          />
        ) : (
          <span className="bl-card-placeholder">{post.category.slice(0, 1).toUpperCase()}</span>
        )}
      </Link>
      <div className="bl-card-body">
        <Link href={categoryPath(slugify(post.category) || "general")} className="bl-pill">
          {post.category}
        </Link>
        <h2 className="bl-card-title">
          <Link href={postPath(post.slug)}>{post.title}</Link>
        </h2>
        {post.excerpt && <p className="bl-card-excerpt">{post.excerpt}</p>}
        <p className="bl-meta">
          <time dateTime={post.publishedAt ?? undefined}>{formatPostDate(post.publishedAt)}</time>
          <span aria-hidden>·</span>
          <span>{post.readingMinutes} min read</span>
        </p>
      </div>
    </article>
  );
}
