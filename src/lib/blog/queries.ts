import { createClient } from "@supabase/supabase-js";
import { POST_LIST_COLUMNS, rowToPost, type BlogPost, type BlogPostRow } from "./types";
import { slugify } from "./slug";

// Public (signed-out) reads of published posts. Uses a plain anon-key client
// with no cookies, so the blog pages can be cached and revalidated like static
// pages. Row Level Security (0012_blog.sql) only lets this client see posts
// that are published, so a draft can never leak through here. Every function
// returns an empty result instead of throwing when Supabase is not configured
// or the table does not exist yet, so the site still builds and /blog shows its
// "no posts yet" state.

function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

type ListPost = Omit<BlogPost, "body"> & { body: string };

function summaryFromRow(row: BlogPostRow): ListPost {
  return rowToPost({ ...row, body: "" });
}

/** Newest first. `category` is the category's display name. */
export async function listPublishedPosts(options: { category?: string; limit?: number } = {}): Promise<ListPost[]> {
  const supabase = publicClient();
  if (!supabase) return [];
  try {
    let query = supabase
      .from("blog_posts")
      .select(POST_LIST_COLUMNS)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(options.limit ?? 100);
    if (options.category) query = query.eq("category", options.category);
    const { data, error } = await query;
    if (error) return [];
    return (data as unknown as BlogPostRow[]).map(summaryFromRow);
  } catch {
    return [];
  }
}

export async function getPublishedPost(slug: string): Promise<BlogPost | null> {
  const supabase = publicClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .maybeSingle();
    if (error || !data) return null;
    return rowToPost(data as BlogPostRow);
  } catch {
    return null;
  }
}

/**
 * Up to `count` other posts for "Keep reading": the ones picked by hand in the
 * editor first, then the same category, then the newest of the rest.
 */
export async function getRelatedPosts(
  post: Pick<BlogPost, "id" | "category"> & { relatedSlugs?: string[] },
  count = 3
): Promise<ListPost[]> {
  const all = await listPublishedPosts({ limit: 60 });
  const others = all.filter((p) => p.id !== post.id);
  const picked = (post.relatedSlugs ?? []).flatMap((slug) => others.filter((p) => p.slug === slug));
  const pickedIds = new Set(picked.map((p) => p.id));
  const remaining = others.filter((p) => !pickedIds.has(p.id));
  const same = remaining.filter((p) => p.category === post.category);
  const rest = remaining.filter((p) => p.category !== post.category);
  return [...picked, ...same, ...rest].slice(0, Math.max(count, picked.length));
}

export interface CategorySummary {
  name: string;
  slug: string;
  count: number;
}

/** Categories that have at least one published post, biggest first. */
export async function listCategories(): Promise<CategorySummary[]> {
  const posts = await listPublishedPosts({ limit: 200 });
  const counts = new Map<string, number>();
  for (const p of posts) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, slug: slugify(name) || "general", count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** For sitemaps: slug + last change of every published post (posts marked noindex are left out). */
export async function listPublishedSlugs(): Promise<{ slug: string; updatedAt: string; category: string }[]> {
  const supabase = publicClient();
  if (!supabase) return [];
  try {
    const base = () =>
      supabase.from("blog_posts").select("slug, updated_at, category").eq("status", "published").lte("published_at", new Date().toISOString());
    // The noindex column exists only after 0016_blog_extras.sql; before that, every post is listed.
    const withFlag = await supabase
      .from("blog_posts")
      .select("slug, updated_at, category, noindex")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .limit(1000);
    const rows = (withFlag.error ? (await base().limit(1000)).data : withFlag.data) as
      | { slug: string; updated_at: string; category: string | null; noindex?: boolean | null }[]
      | null;
    return (rows ?? [])
      .filter((r) => r.noindex !== true)
      .map((r) => ({ slug: r.slug, updatedAt: r.updated_at, category: r.category ?? "General" }));
  } catch {
    return [];
  }
}
