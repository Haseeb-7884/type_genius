import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

export interface NotificationItem {
  id: string;
  title: string;
  text: string;
  href: string;
  /** ISO time of the event, newest first. */
  at: string;
}

const MAX_ITEMS = 12;

function clip(value: string | null | undefined, max: number, fallback: string): string {
  const text = (value ?? "").trim() || fallback;
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** Runs a query and returns [] if it fails (a missing table or permission must never break the bell). */
async function safe<T>(query: PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  try {
    const { data, error } = await query;
    return error || !data ? [] : data;
  } catch {
    return [];
  }
}

function newest(items: NotificationItem[]): NotificationItem[] {
  return items
    .filter((i) => Number.isFinite(Date.parse(i.at)))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, MAX_ITEMS);
}

/** What the admin needs to know: new accounts, certificates and custom tests. */
export async function adminNotifications(adminId: string): Promise<NotificationItem[]> {
  const db = createAdminClient();
  const [accounts, certificates, tests] = await Promise.all([
    safe<{ id: string; display_name: string | null; created_at: string }>(
      db.from("profiles").select("id, display_name, created_at").neq("id", adminId).order("created_at", { ascending: false }).limit(6)
    ),
    safe<{ id: string; holder_name: string | null; wpm: number; issued_at: string }>(
      db.from("certificates").select("id, holder_name, wpm, issued_at").order("issued_at", { ascending: false }).limit(6)
    ),
    safe<{ id: string; title: string | null; created_at: string }>(
      db.from("custom_tests").select("id, title, created_at").order("created_at", { ascending: false }).limit(4)
    ),
  ]);

  return newest([
    ...accounts.map((p) => ({
      id: `account:${p.id}`,
      title: "New account",
      text: `${clip(p.display_name, 60, "A new member")} joined TypeGenius.`,
      href: "/admin/users",
      at: p.created_at,
    })),
    ...certificates.map((c) => ({
      id: `certificate:${c.id}`,
      title: "Certificate issued",
      text: `${clip(c.holder_name, 60, "A member")} earned a certificate at ${Math.round(Number(c.wpm) || 0)} WPM.`,
      href: "/admin/certificates",
      at: c.issued_at,
    })),
    ...tests.map((t) => ({
      id: `custom-test:${t.id}`,
      title: "Custom test added",
      text: `"${clip(t.title, 70, "Untitled")}" was created.`,
      href: "/admin/custom-tests",
      at: t.created_at,
    })),
  ]);
}

/** What a member sees: a welcome, their own certificates and new blog posts. Reads go through the member's own session (row level security applies). */
export async function memberNotifications(userId: string, db: SupabaseClient): Promise<NotificationItem[]> {
  const since = new Date(Date.now() - 45 * 24 * 3600 * 1000).toISOString();
  const [profile, certificates, posts] = await Promise.all([
    safe<{ created_at: string }>(db.from("profiles").select("created_at").eq("id", userId).limit(1)),
    safe<{ id: string; wpm: number; issued_at: string }>(
      db.from("certificates").select("id, wpm, issued_at").eq("user_id", userId).order("issued_at", { ascending: false }).limit(4)
    ),
    safe<{ id: string; title: string; slug: string; published_at: string }>(
      db
        .from("blog_posts")
        .select("id, title, slug, published_at")
        .eq("status", "published")
        .gte("published_at", since)
        .lte("published_at", new Date().toISOString())
        .order("published_at", { ascending: false })
        .limit(4)
    ),
  ]);

  const items: NotificationItem[] = [
    ...certificates.map((c) => ({
      id: `certificate:${c.id}`,
      title: "Certificate earned",
      text: `You reached ${Math.round(Number(c.wpm) || 0)} WPM and earned a certificate.`,
      href: "/dashboard/certificates",
      at: c.issued_at,
    })),
    ...posts.map((p) => ({
      id: `post:${p.id}`,
      title: "New on the blog",
      text: clip(p.title, 90, "A new article"),
      href: `/blog/${p.slug}`,
      at: p.published_at,
    })),
  ];
  if (profile[0]?.created_at) {
    items.push({
      id: `welcome:${userId}`,
      title: "Welcome to TypeGenius",
      text: "Your dashboard is ready. Take a typing test to start building your stats.",
      href: "/dashboard/test",
      at: profile[0].created_at,
    });
  }
  return newest(items);
}
