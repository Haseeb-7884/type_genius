"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidSlug, parseTags, slugify } from "@/lib/blog/slug";
import { readingMinutes, safeUrl } from "@/lib/blog/markdown";
import { MAX_RELATED, parseFaqs, type BlogFaq } from "@/lib/blog/types";
import { isMissingTable } from "@/lib/admin/blog-queries";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TABLE_MISSING = "The blog table doesn't exist yet. Run supabase/migrations/0012_blog.sql in the Supabase SQL editor first.";
const EXTRAS_MISSING =
  "The new article fields (quick answer, FAQs, noindex, related articles, file) need a one-time database update. Run supabase/migrations/0016_blog_extras.sql in the Supabase SQL editor, then save again.";

/** What the editor gets back when a save fails. Nothing is lost: the form keeps its own state. */
export interface SaveState {
  error: string;
  /** Names of the fields to highlight, e.g. ["title", "slug"]. */
  fields: string[];
}

/** What the background draft save gets back. */
export interface AutosaveResult {
  ok: boolean;
  /** Nothing to save yet (no title) or the post is live: not an error. */
  skipped?: boolean;
  id?: string;
  error?: string;
}

function fail(error: string, ...fields: string[]): SaveState {
  return { error, fields };
}

function text(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").replace(/\r\n/g, "\n");
}

type Intent = "draft" | "publish" | "save" | "unpublish" | "schedule";

function parseIntent(value: string): Intent {
  return value === "draft" || value === "publish" || value === "unpublish" || value === "schedule" ? value : "save";
}

/** True when the error means "a column from 0016_blog_extras.sql isn't there yet". */
function isMissingColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return error.code === "42703" || error.code === "PGRST204" || (msg.includes("column") && (msg.includes("does not exist") || msg.includes("schema cache")));
}

/** Pages that show a post (or the lists it appears in) must refresh when it changes. */
function revalidatePost(...slugAndCategory: { slug: string; category: string }[]) {
  revalidatePath("/blog");
  revalidatePath("/blog/rss.xml");
  revalidatePath("/blog/sitemap.xml");
  revalidatePath("/admin/blog");
  for (const { slug, category } of slugAndCategory) {
    revalidatePath(`/blog/${slug}`);
    revalidatePath(`/blog/category/${slugify(category) || "general"}`);
  }
}

interface Parsed {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category: string;
  tags: string[];
  coverImageUrl: string;
  coverImageAlt: string;
  authorName: string;
  seoTitle: string;
  seoDescription: string;
  quickAnswer: string;
  faqs: BlogFaq[];
  noindex: boolean;
  related: string[];
  downloadUrl: string;
  downloadName: string;
  scheduledAt: string;
}

/** Reads and validates every field. The browser form is only a convenience: this is the real check. */
function parseForm(formData: FormData): { ok: true; v: Parsed } | { ok: false; state: SaveState } {
  const id = text(formData, "id");
  if (id && !UUID.test(id)) return { ok: false, state: fail("That post id isn't valid. Reload the page and try again.") };

  const title = text(formData, "title").trim();
  const slugInput = text(formData, "slug").trim().toLowerCase();
  const slug = slugInput || slugify(title);
  const excerpt = text(formData, "excerpt").trim();
  const body = text(formData, "body");
  const category = text(formData, "category").trim() || "General";
  const tags = parseTags(text(formData, "tags"));
  const coverImageUrl = text(formData, "coverImageUrl").trim();
  const coverImageAlt = text(formData, "coverImageAlt").trim();
  const authorName = text(formData, "authorName").trim() || "TypeGenius";
  const seoTitle = text(formData, "seoTitle").trim();
  const seoDescription = text(formData, "seoDescription").trim();
  const quickAnswer = text(formData, "quickAnswer").trim();
  const faqs = parseFaqs(text(formData, "faqs"));
  const noindex = text(formData, "noindex") === "1";
  const related = text(formData, "related")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const downloadUrl = text(formData, "downloadUrl").trim();
  const downloadName = text(formData, "downloadName").trim();
  const scheduledAt = text(formData, "scheduledAt").trim();

  const bad = (error: string, ...fields: string[]) => ({ ok: false as const, state: fail(error, ...fields) });

  if (title.length < 3 || title.length > 140) return bad("The title needs 3 to 140 characters.", "title");
  if (!isValidSlug(slug)) {
    return bad("The address (slug) can use lowercase letters, numbers and single hyphens, 3 to 90 characters.", "slug");
  }
  if (excerpt.length > 320) return bad("The summary can be at most 320 characters.", "excerpt");
  if (body.length > 200_000) return bad("The article is too long (200,000 characters at most).", "body");
  if (category.length > 40) return bad("The category can be at most 40 characters.", "category");
  if (authorName.length > 60) return bad("The author name can be at most 60 characters.", "authorName");
  if (seoTitle.length > 120) return bad("The SEO title can be at most 120 characters.", "seoTitle");
  if (seoDescription.length > 320) return bad("The SEO description can be at most 320 characters.", "seoDescription");
  if (coverImageAlt.length > 200) return bad("The cover image description can be at most 200 characters.", "coverImageAlt");
  if (quickAnswer.length > 400) return bad("The quick answer can be at most 400 characters.", "quickAnswer");
  if (related.length > MAX_RELATED || related.some((r) => !isValidSlug(r))) return bad("Pick up to 5 related articles from the list.", "related");
  if (coverImageUrl) {
    const ok = safeUrl(coverImageUrl, false);
    if (!ok || coverImageUrl.length > 1000) {
      return bad("The cover image must be a full https:// link or a path on this site such as /blog/cover.jpg.", "coverImageUrl");
    }
  }
  if (downloadUrl) {
    const ok = safeUrl(downloadUrl, false);
    if (!ok || downloadUrl.length > 1000) return bad("The download must be a full https:// link or a path on this site.", "downloadUrl");
  }
  if (downloadName.length > 120) return bad("The download name can be at most 120 characters.", "downloadUrl");

  return {
    ok: true,
    v: {
      id,
      title,
      slug,
      excerpt,
      body,
      category,
      tags,
      coverImageUrl,
      coverImageAlt,
      authorName,
      seoTitle,
      seoDescription,
      quickAnswer,
      faqs,
      noindex,
      related: related.filter((r) => r !== slug),
      downloadUrl,
      downloadName,
      scheduledAt,
    },
  };
}

interface ExistingRow {
  id: string;
  slug: string;
  category: string | null;
  status: string;
  published_at: string | null;
  /** True when the database already has the 0016 columns. */
  hasExtras: boolean;
}

async function loadExisting(id: string): Promise<{ row: ExistingRow | null; error: SaveState | null }> {
  if (!id) return { row: null, error: null };
  const { data, error } = await createAdminClient().from("blog_posts").select("*").eq("id", id).maybeSingle();
  if (isMissingTable(error)) return { row: null, error: fail(TABLE_MISSING) };
  if (error) return { row: null, error: fail(`Couldn't load the post: ${error.message}`) };
  if (!data) return { row: null, error: fail("That post no longer exists. It may have been deleted.") };
  const r = data as Record<string, unknown>;
  return {
    row: {
      id: r.id as string,
      slug: r.slug as string,
      category: (r.category as string | null) ?? null,
      status: r.status as string,
      published_at: (r.published_at as string | null) ?? null,
      hasExtras: "noindex" in r,
    },
    error: null,
  };
}

/** The columns every save writes, plus the 0016 columns when they are needed (or already exist). */
function buildRow(v: Parsed, existing: ExistingRow | null, status: "draft" | "published", publishedAt: string | null) {
  const base = {
    slug: v.slug,
    title: v.title,
    excerpt: v.excerpt,
    body: v.body,
    cover_image_url: v.coverImageUrl || null,
    cover_image_alt: v.coverImageAlt || null,
    category: v.category,
    tags: v.tags,
    status,
    author_name: v.authorName,
    seo_title: v.seoTitle || null,
    seo_description: v.seoDescription || null,
    reading_minutes: readingMinutes(v.body),
    published_at: publishedAt,
    updated_at: new Date().toISOString(),
  };
  const usesExtras = Boolean(v.quickAnswer || v.faqs.length || v.noindex || v.related.length || v.downloadUrl || v.downloadName);
  if (!usesExtras && !existing?.hasExtras) return base;
  return {
    ...base,
    quick_answer: v.quickAnswer || null,
    faqs: v.faqs,
    noindex: v.noindex,
    related_slugs: v.related,
    download_url: v.downloadUrl || null,
    download_name: v.downloadName || null,
  };
}

/**
 * Create or update a post. Always re-checks the caller (a server action is a
 * public POST endpoint, so the page guard is not enough), validates every
 * field on the server (the browser form is only a convenience), writes with
 * the service-role client (blog_posts has no write policy for anyone else),
 * and redirects to the post's editor so the next save updates the same row.
 */
export async function savePost(_prev: SaveState | null, formData: FormData): Promise<SaveState | null> {
  const { user } = await requireAdmin();

  const intent = parseIntent(text(formData, "intent"));
  const parsed = parseForm(formData);
  if (!parsed.ok) return parsed.state;
  const v = parsed.v;

  const { row: existing, error: loadError } = await loadExisting(v.id);
  if (loadError) return loadError;

  const now = Date.now();
  const existingAt = existing?.published_at ? new Date(existing.published_at).getTime() : NaN;
  const wasLive = existing?.status === "published" && Number.isFinite(existingAt) && existingAt <= now;
  const currentStatus = existing?.status === "published" ? "published" : "draft";

  let status: "draft" | "published";
  let publishedAt: string | null;

  if (intent === "schedule") {
    const when = new Date(v.scheduledAt);
    if (!v.scheduledAt || Number.isNaN(when.getTime())) return fail("Pick the date and time to publish.", "scheduledAt");
    if (when.getTime() < now + 60_000) return fail("Pick a time in the future.", "scheduledAt");
    if (when.getTime() > now + 2 * 365 * 86_400_000) return fail("Pick a time within the next two years.", "scheduledAt");
    status = "published";
    publishedAt = when.toISOString();
  } else if (intent === "publish") {
    status = "published";
    // First publish stamps "now"; a post that was live before keeps its original date; a future (scheduled) date becomes now.
    const keepDate = Boolean(existing?.published_at) && existingAt <= now;
    publishedAt = keepDate ? (existing?.published_at ?? null) : new Date(now).toISOString();
  } else if (intent === "draft" || intent === "unpublish") {
    status = "draft";
    publishedAt = existing?.published_at ?? null;
  } else {
    status = currentStatus;
    publishedAt = status === "published" ? (existing?.published_at ?? new Date(now).toISOString()) : (existing?.published_at ?? null);
  }

  if (status === "published" && v.body.trim().length === 0) return fail("Write the article before publishing it.", "body");

  const row = buildRow(v, existing, status, publishedAt);
  const supabase = createAdminClient();

  let savedId = existing?.id ?? "";
  if (existing) {
    const { error } = await supabase.from("blog_posts").update(row).eq("id", existing.id);
    if (error) {
      if (isMissingTable(error)) return fail(TABLE_MISSING);
      if (isMissingColumn(error)) return fail(EXTRAS_MISSING);
      if (error.code === "23505") return fail("Another post already uses that address. Pick a different slug.", "slug");
      return fail(`Couldn't save: ${error.message}`);
    }
  } else {
    const { data, error } = await supabase
      .from("blog_posts")
      .insert({ ...row, author_id: user.id })
      .select("id")
      .single();
    if (error) {
      if (isMissingTable(error)) return fail(TABLE_MISSING);
      if (isMissingColumn(error)) return fail(EXTRAS_MISSING);
      if (error.code === "23505") return fail("Another post already uses that address. Pick a different slug.", "slug");
      return fail(`Couldn't save: ${error.message}`);
    }
    savedId = data.id as string;
  }

  revalidatePost({ slug: v.slug, category: v.category }, ...(existing ? [{ slug: existing.slug, category: existing.category ?? "General" }] : []));

  const saved =
    intent === "schedule"
      ? "scheduled"
      : intent === "publish"
        ? wasLive
          ? "updated"
          : "published"
        : intent === "unpublish"
          ? "unpublished"
          : intent === "draft"
            ? "draft"
            : "updated";
  redirect(`/admin/blog/${savedId}?saved=${saved}`);
}

/**
 * Background save of a draft while the editor is open. Never touches a live or
 * scheduled post (those change only when the editor presses Update / Publish)
 * and never refreshes any page, so the editor keeps the cursor where it was.
 */
export async function autosaveDraft(formData: FormData): Promise<AutosaveResult> {
  const { user } = await requireAdmin();

  if (text(formData, "title").trim().length < 3) return { ok: true, skipped: true };
  const parsed = parseForm(formData);
  if (!parsed.ok) return { ok: false, error: parsed.state.error };
  const v = parsed.v;

  const { row: existing, error: loadError } = await loadExisting(v.id);
  if (loadError) return { ok: false, error: loadError.error };
  if (existing?.status === "published") return { ok: true, skipped: true };

  const row = buildRow(v, existing, "draft", existing?.published_at ?? null);
  const supabase = createAdminClient();

  if (existing) {
    const { error } = await supabase.from("blog_posts").update(row).eq("id", existing.id);
    if (error) return { ok: false, error: autosaveError(error) };
    return { ok: true, id: existing.id };
  }
  const { data, error } = await supabase
    .from("blog_posts")
    .insert({ ...row, author_id: user.id })
    .select("id")
    .single();
  if (error) return { ok: false, error: autosaveError(error) };
  return { ok: true, id: data.id as string };
}

function autosaveError(error: { code?: string; message?: string }): string {
  if (isMissingTable(error)) return TABLE_MISSING;
  if (isMissingColumn(error)) return EXTRAS_MISSING;
  if (error.code === "23505") return "Another post already uses that address. Pick a different slug.";
  return `Couldn't save: ${error.message ?? "unknown error"}`;
}

/** Publish or unpublish straight from the list. `back` keeps the list's search and page. */
export async function setPostStatus(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id");
  const status = text(formData, "status") === "published" ? "published" : "draft";
  const back = listUrl(text(formData, "back"));
  if (!UUID.test(id)) redirect(withNotice(back, "invalid", "error"));

  const supabase = createAdminClient();
  const { data: post, error: readError } = await supabase
    .from("blog_posts")
    .select("slug, category, body, published_at")
    .eq("id", id)
    .maybeSingle();
  if (readError || !post) redirect(withNotice(back, "failed", "error"));
  if (status === "published" && !String(post.body ?? "").trim()) redirect(withNotice(back, "empty", "error"));

  const existingAt = post.published_at ? new Date(post.published_at as string).getTime() : NaN;
  const keepDate = Number.isFinite(existingAt) && existingAt <= Date.now();
  const { error } = await supabase
    .from("blog_posts")
    .update({
      status,
      published_at: status === "published" ? (keepDate ? post.published_at : new Date().toISOString()) : post.published_at,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) redirect(withNotice(back, "failed", "error"));

  revalidatePost({ slug: post.slug as string, category: (post.category as string | null) ?? "General" });
  redirect(withNotice(back, status === "published" ? "published" : "unpublished", "ok"));
}

/** Permanently delete a post (the editor and the list both confirm first). */
export async function deletePost(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id");
  const back = listUrl(text(formData, "back"));
  if (!UUID.test(id)) redirect(withNotice(back, "invalid", "error"));

  const supabase = createAdminClient();
  const { data: post } = await supabase.from("blog_posts").select("slug, category").eq("id", id).maybeSingle();
  const { error } = await supabase.from("blog_posts").delete().eq("id", id);
  if (error) redirect(withNotice(back, "failed", "error"));

  if (post) revalidatePost({ slug: post.slug as string, category: (post.category as string | null) ?? "General" });
  redirect(withNotice(back, "deleted", "ok"));
}

/** Only the list's own search / filter / page settings are carried back; anything else falls back to the plain list. */
function listUrl(back: string): URLSearchParams {
  const params = new URLSearchParams();
  if (back.startsWith("/admin/blog") && !back.startsWith("//")) {
    try {
      const url = new URL(back, "http://local.invalid");
      if (url.pathname === "/admin/blog") {
        const q = url.searchParams.get("q");
        const status = url.searchParams.get("status");
        const page = url.searchParams.get("page");
        if (q) params.set("q", q.slice(0, 100));
        if (status === "published" || status === "draft" || status === "scheduled") params.set("status", status);
        if (page && /^\d{1,4}$/.test(page)) params.set("page", page);
      }
    } catch {
      // fall back to the plain list
    }
  }
  return params;
}

function withNotice(params: URLSearchParams, notice: string, type: "ok" | "error"): string {
  const next = new URLSearchParams(params);
  next.set("notice", notice);
  next.set("type", type);
  return `/admin/blog?${next.toString()}`;
}
