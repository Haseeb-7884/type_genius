import { createAdminClient } from "@/lib/supabase/admin";
import { POST_LIST_COLUMNS, rowToPost, type BlogPost, type BlogPostRow } from "@/lib/blog/types";

// Admin-side blog reads. Service-role client, so drafts are visible; only
// ever called from src/app/admin/** pages, which sit behind requireAdmin().

/** True when the error means "run 0012_blog.sql first" rather than a real failure. */
export function isMissingTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "42P01" || // Postgres: undefined_table
    error.code === "PGRST205" || // PostgREST: table not in schema cache
    (msg.includes("blog_posts") && (msg.includes("does not exist") || msg.includes("schema cache")))
  );
}

export interface AdminPostList {
  posts: Omit<BlogPost, "body">[];
  tableMissing: boolean;
}

export async function listAdminPosts(): Promise<AdminPostList> {
  const { data, error } = await createAdminClient()
    .from("blog_posts")
    .select(POST_LIST_COLUMNS)
    .order("updated_at", { ascending: false })
    .limit(500);
  if (isMissingTable(error)) return { posts: [], tableMissing: true };
  if (error) throw new Error(error.message);
  return {
    posts: (data as unknown as BlogPostRow[]).map((row) => {
      const { body: _body, ...rest } = rowToPost({ ...row, body: "" });
      void _body;
      return rest;
    }),
    tableMissing: false,
  };
}

export async function getAdminPost(id: string): Promise<{ post: BlogPost | null; tableMissing: boolean }> {
  const { data, error } = await createAdminClient().from("blog_posts").select("*").eq("id", id).maybeSingle();
  if (isMissingTable(error)) return { post: null, tableMissing: true };
  if (error) throw new Error(error.message);
  return { post: data ? rowToPost(data as BlogPostRow) : null, tableMissing: false };
}

/** Cheap check used by the New post page to show the setup message before anyone writes an article. */
export async function blogTableExists(): Promise<boolean> {
  const { error } = await createAdminClient().from("blog_posts").select("id", { count: "exact", head: true });
  return !isMissingTable(error);
}

/** What the editor needs besides the article itself: categories already in use and published articles to pick as "related". */
export async function getEditorContext(excludeId?: string): Promise<{ categories: string[]; relatedOptions: { slug: string; title: string }[] }> {
  try {
    const { posts } = await listAdminPosts();
    const now = Date.now();
    return {
      categories: [...new Set(posts.map((p) => p.category).filter(Boolean))],
      relatedOptions: posts
        .filter((p) => p.id !== excludeId && p.status === "published" && p.publishedAt && new Date(p.publishedAt).getTime() <= now)
        .map((p) => ({ slug: p.slug, title: p.title })),
    };
  } catch {
    return { categories: [], relatedOptions: [] };
  }
}
