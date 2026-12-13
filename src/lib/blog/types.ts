// Shared shapes for the blog. `BlogPost` is the app-side (camelCase) view of a
// row in public.blog_posts (supabase/migrations/0012_blog.sql).

export type BlogStatus = "draft" | "published";

/** What readers (and the list) should treat a post as: a published post dated in the future is "scheduled". */
export type BlogPhase = "draft" | "scheduled" | "live";

export interface BlogFaq {
  question: string;
  answer: string;
}

export const MAX_FAQS = 8;
export const MAX_RELATED = 5;

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  category: string;
  tags: string[];
  status: BlogStatus;
  authorName: string;
  seoTitle: string | null;
  seoDescription: string | null;
  readingMinutes: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Two or three sentences that answer the main question; shown at the top of the article. */
  quickAnswer: string;
  faqs: BlogFaq[];
  /** Ask search engines not to list this article. */
  noindex: boolean;
  /** Hand-picked "keep reading" posts (addresses). Empty = chosen automatically. */
  relatedSlugs: string[];
  downloadUrl: string | null;
  downloadName: string | null;
}

/** The raw database row (snake_case). */
export interface BlogPostRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string | null;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  category: string | null;
  tags: string[] | null;
  status: string;
  author_name: string | null;
  seo_title: string | null;
  seo_description: string | null;
  reading_minutes: number | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  // Added by 0016_blog_extras.sql: absent until that migration has been run.
  quick_answer?: string | null;
  faqs?: unknown;
  noindex?: boolean | null;
  related_slugs?: string[] | null;
  download_url?: string | null;
  download_name?: string | null;
}

/** Keeps only well-formed question / answer pairs (at most MAX_FAQS) from whatever the database or a form sent. */
export function parseFaqs(value: unknown): BlogFaq[] {
  let list: unknown = value;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  const out: BlogFaq[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const question = String((item as { question?: unknown }).question ?? "").trim().slice(0, 200);
    const answer = String((item as { answer?: unknown }).answer ?? "").trim().slice(0, 1000);
    if (question && answer) out.push({ question, answer });
    if (out.length >= MAX_FAQS) break;
  }
  return out;
}

export function postPhase(post: Pick<BlogPost, "status" | "publishedAt">, now: number = Date.now()): BlogPhase {
  if (post.status !== "published") return "draft";
  const at = post.publishedAt ? new Date(post.publishedAt).getTime() : NaN;
  return Number.isFinite(at) && at > now ? "scheduled" : "live";
}

export function rowToPost(row: BlogPostRow): BlogPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt ?? "",
    body: row.body ?? "",
    coverImageUrl: row.cover_image_url,
    coverImageAlt: row.cover_image_alt,
    category: row.category ?? "General",
    tags: row.tags ?? [],
    status: row.status === "published" ? "published" : "draft",
    authorName: row.author_name ?? "TypeGenius",
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    readingMinutes: Math.max(1, row.reading_minutes ?? 1),
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    quickAnswer: row.quick_answer ?? "",
    faqs: parseFaqs(row.faqs),
    noindex: row.noindex === true,
    relatedSlugs: (row.related_slugs ?? []).slice(0, MAX_RELATED),
    downloadUrl: row.download_url ?? null,
    downloadName: row.download_name ?? null,
  };
}

/** Columns the list pages need (no body). */
export const POST_LIST_COLUMNS =
  "id, slug, title, excerpt, cover_image_url, cover_image_alt, category, tags, status, author_name, seo_title, seo_description, reading_minutes, published_at, created_at, updated_at";

/** Suggested categories (the field accepts any short text). */
export const BLOG_CATEGORIES = ["Guides", "Tips", "Practice", "Product updates", "News"] as const;
