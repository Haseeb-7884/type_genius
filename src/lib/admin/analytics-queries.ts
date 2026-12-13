import { createAdminClient } from "@/lib/supabase/admin";
import {
  buildAnalytics,
  normalizeMonthly,
  normalizeReport,
  type AnalyticsData,
  type RangeDays,
} from "./analytics";

// Reads for /admin/analytics, through the service-role client (the page sits
// behind requireAdmin()). The heavy lifting happens in the database functions
// from supabase/migrations/0013_analytics.sql, so this stays fast however many
// visits are stored.

const DAY = 86_400_000;

/** Thrown when migration 0013 has not been run, so the page can show the setup steps. */
export class AnalyticsNotInstalledError extends Error {
  constructor() {
    super("The analytics tables are not installed yet (run supabase/migrations/0013_analytics.sql).");
    this.name = "AnalyticsNotInstalledError";
  }
}

function isMissing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST202" ||
    error.code === "PGRST205" ||
    error.code === "42883" ||
    error.code === "42P01" ||
    /could not find the (function|table)|does not exist|schema cache/i.test(error.message ?? "")
  );
}

export interface ArticleTitles {
  [slug: string]: string;
}

export async function getAnalytics(rangeDays: RangeDays): Promise<{ data: AnalyticsData; articleTitles: ArticleTitles }> {
  const supabase = createAdminClient();
  const now = new Date();
  const todayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = todayStart - (rangeDays - 1) * DAY;
  const end = todayStart + DAY;
  const prevStart = start - rangeDays * DAY;

  const [cur, prev, monthly] = await Promise.all([
    supabase.rpc("admin_traffic_report", { p_from: new Date(start).toISOString(), p_to: new Date(end).toISOString() }),
    supabase.rpc("admin_traffic_report", { p_from: new Date(prevStart).toISOString(), p_to: new Date(start).toISOString() }),
    supabase.rpc("admin_traffic_monthly", { p_months: 6 }),
  ]);

  for (const res of [cur, prev, monthly]) {
    if (res.error) {
      if (isMissing(res.error)) throw new AnalyticsNotInstalledError();
      throw new Error(res.error.message);
    }
  }

  const data = buildAnalytics({
    now,
    rangeDays,
    cur: normalizeReport(cur.data),
    prev: normalizeReport(prev.data),
    monthly: normalizeMonthly(monthly.data),
  });

  // Blog post titles for the "Most read articles" list (best effort: the blog table may not exist).
  const articleTitles: ArticleTitles = {};
  if (data.articles.length > 0) {
    try {
      const { data: posts } = await supabase
        .from("blog_posts")
        .select("slug, title")
        .in(
          "slug",
          data.articles.map((a) => a.slug)
        );
      for (const p of posts ?? []) articleTitles[p.slug as string] = p.title as string;
    } catch {
      // titles are optional
    }
  }

  return { data, articleTitles };
}
