import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/types";
import { buildOverview, type OverviewMetrics, type RangeDays, type RawResult } from "./overview";

// Every read in this file goes through the service-role client
// (createAdminClient) rather than any of the RLS-scoped ones, and every
// export here is only ever called from src/app/admin/** pages, which sit
// behind requireAdmin(). None of these tables have a foreign key straight
// from e.g. results.user_id to public.profiles.id (both instead point at
// auth.users.id independently), so PostgREST can't auto-embed a join
// between them — the helpers below fetch rows and profile display names
// separately and merge in JS rather than assuming a relationship the
// schema doesn't declare.

async function getDisplayNamesById(ids: string[]): Promise<Map<string, string | null>> {
  if (ids.length === 0) return new Map();
  const supabase = createAdminClient();
  const { data } = await supabase.from("profiles").select("id, display_name").in("id", ids);
  return new Map((data ?? []).map((p) => [p.id as string, p.display_name as string | null]));
}

function uniqueUserIds(ids: (string | null | undefined)[]): string[] {
  return Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
}

// ─── Users ──────────────────────────────────────────────────────────────

export interface AdminUserRow {
  id: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
  xp: number;
  streakCount: number;
  createdAt: string;
  lastSignInAt: string | null;
}

// auth.admin.listUsers() pages at 200 for now — plenty for a project this
// size. Swap in real page/perPage params on the Users page once the user
// base outgrows a single page.
const USER_PAGE_SIZE = 200;

export async function listAdminUsers(): Promise<AdminUserRow[]> {
  const supabase = createAdminClient();

  const { data: usersPage, error } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: USER_PAGE_SIZE,
  });
  if (error) throw error;

  const users = usersPage.users;
  if (users.length === 0) return [];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, role, xp, streak_count")
    .in(
      "id",
      users.map((u) => u.id)
    );

  const profileById = new Map((profiles ?? []).map((p) => [p.id as string, p]));

  return users
    .map((u) => {
      const profile = profileById.get(u.id);
      return {
        id: u.id,
        email: u.email ?? null,
        displayName:
          (profile?.display_name as string | null | undefined) ??
          (u.user_metadata?.full_name as string | undefined) ??
          null,
        role: ((profile?.role as UserRole | undefined) ?? "user") as UserRole,
        xp: (profile?.xp as number | undefined) ?? 0,
        streakCount: (profile?.streak_count as number | undefined) ?? 0,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at ?? null,
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// ─── Overview ───────────────────────────────────────────────────────────

// PostgREST caps one response at 1,000 rows (the project's "max rows"
// setting), so a plain .limit(10000) would silently stop at 1,000. Page
// through with .range() instead, up to MAX_ROWS, so the period maths stay
// right until the site is far busier than it is today.
const PAGE = 1000;
const MAX_ROWS = 10_000;

async function fetchPaged<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<{ rows: T[]; truncated: boolean }> {
  const rows: T[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < PAGE) return { rows, truncated: false };
  }
  return { rows, truncated: true };
}

export interface OverviewData extends OverviewMetrics {
  totals: {
    users: number;
    results: number;
    certificates: number;
    customTests: number;
    gameSessions: number;
    admins: number;
  };
  recentResults: AdminResultRow[];
  recentUsers: AdminUserRow[];
  /** More rows existed than the page limit, so period figures are approximate. */
  truncated: boolean;
}

export async function getOverview(rangeDays: RangeDays): Promise<OverviewData> {
  const supabase = createAdminClient();
  const now = new Date();
  const dayMs = 86_400_000;
  const todayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const since = new Date(todayStart - (2 * rangeDays - 1) * dayMs).toISOString();

  const resultsPromise = (async () => {
    const withVerdicts = await fetchPaged<RawResult>((from, to) =>
      supabase
        .from("results")
        .select("created_at, net_wpm, duration_seconds, user_id, verified")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .range(from, to)
    ).catch(() => null);
    if (withVerdicts) return withVerdicts;
    // verified only exists once migration 0010 has been run.
    return fetchPaged<RawResult>((from, to) =>
      supabase
        .from("results")
        .select("created_at, net_wpm, duration_seconds, user_id")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .range(from, to)
    );
  })();

  const [results, signups, certs, resultsTotal, certsTotal, customTotal, profilesTotal, adminsTotal, gameStats, recentResults, recentUsers] =
    await Promise.all([
      resultsPromise,
      fetchPaged<{ created_at: string }>((from, to) =>
        supabase.from("profiles").select("created_at").gte("created_at", since).order("created_at", { ascending: false }).range(from, to)
      ),
      fetchPaged<{ issued_at: string }>((from, to) =>
        supabase.from("certificates").select("issued_at").gte("issued_at", since).order("issued_at", { ascending: false }).range(from, to)
      ),
      supabase.from("results").select("id", { count: "exact", head: true }),
      supabase.from("certificates").select("id", { count: "exact", head: true }),
      supabase.from("custom_tests").select("id", { count: "exact", head: true }),
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin"),
      supabase.from("game_stats").select("played_count"),
      listAdminResults(6, { order: "recent" }).catch(() => [] as AdminResultRow[]),
      listAdminUsers().then((u) => u.slice(0, 6)).catch(() => [] as AdminUserRow[]),
    ]);

  const metrics = buildOverview({
    now,
    rangeDays,
    results: results.rows,
    signups: signups.rows.map((r) => r.created_at),
    certificates: certs.rows.map((r) => r.issued_at),
  });

  return {
    ...metrics,
    totals: {
      users: profilesTotal.count ?? 0,
      results: resultsTotal.count ?? 0,
      certificates: certsTotal.count ?? 0,
      customTests: customTotal.count ?? 0,
      gameSessions: (gameStats.data ?? []).reduce(
        (sum, row) => sum + ((row.played_count as number | undefined) ?? 0),
        0
      ),
      admins: adminsTotal.count ?? 0,
    },
    recentResults,
    recentUsers,
    truncated: results.truncated || signups.truncated || certs.truncated,
  };
}

// ─── Results ────────────────────────────────────────────────────────────

export interface AdminResultRow {
  id: string;
  userId: string | null;
  displayName: string | null;
  wpm: number;
  accuracy: number;
  netWpm: number;
  durationSeconds: number;
  mode: string;
  isBenchmark: boolean;
  createdAt: string;
  /** Passed the keystroke-proof check (0010). null = that migration isn't installed yet. */
  verified: boolean | null;
  /** Why it did not pass (reason codes, see lib/anticheat/verdict.ts). */
  flags: string[];
}

interface RawAdminResult {
  id: string;
  user_id: string | null;
  wpm: number;
  accuracy: number;
  net_wpm: number;
  duration_seconds: number;
  mode: string;
  is_benchmark: boolean;
  created_at: string;
  verified?: boolean | null;
  flags?: string[] | null;
}

export interface ListResultsOptions {
  /** "wpm" = best first (default), "recent" = newest first. */
  order?: "wpm" | "recent";
  /** Only results that failed the keystroke check (needs migration 0010). */
  onlyFlagged?: boolean;
}

export async function listAdminResults(limit = 100, options: ListResultsOptions = {}): Promise<AdminResultRow[]> {
  const supabase = createAdminClient();
  const { order = "wpm", onlyFlagged = false } = options;
  const columns = "id, user_id, wpm, accuracy, net_wpm, duration_seconds, mode, is_benchmark, created_at";
  const orderColumn = order === "recent" ? "created_at" : "wpm";

  let withQuery = supabase.from("results").select(`${columns}, verified, flags`);
  if (onlyFlagged) withQuery = withQuery.eq("verified", false);
  const withVerdicts = await withQuery.order(orderColumn, { ascending: false }).limit(limit);

  let rows = (withVerdicts.data ?? []) as RawAdminResult[];
  if (withVerdicts.error) {
    // verified/flags only exist once migration 0010 has been run, so there
    // is nothing to filter on either: an empty "flagged" list is correct.
    if (onlyFlagged) return [];
    const plain = await supabase.from("results").select(columns).order(orderColumn, { ascending: false }).limit(limit);
    if (plain.error) throw plain.error;
    rows = (plain.data ?? []) as RawAdminResult[];
  }

  const namesById = await getDisplayNamesById(uniqueUserIds(rows.map((r) => r.user_id)));

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    displayName: r.user_id ? namesById.get(r.user_id) ?? null : null,
    wpm: r.wpm,
    accuracy: r.accuracy,
    netWpm: r.net_wpm,
    durationSeconds: r.duration_seconds,
    mode: r.mode,
    isBenchmark: r.is_benchmark,
    createdAt: r.created_at,
    verified: typeof r.verified === "boolean" ? r.verified : null,
    flags: Array.isArray(r.flags) ? r.flags : [],
  }));
}

// ─── Custom tests ───────────────────────────────────────────────────────

export interface AdminCustomTestRow {
  id: string;
  userId: string;
  displayName: string | null;
  title: string;
  bodyPreview: string;
  createdAt: string;
}

export async function listAdminCustomTests(limit = 100): Promise<AdminCustomTestRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("custom_tests")
    .select("id, user_id, title, body, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;

  const rows = data ?? [];
  const namesById = await getDisplayNamesById(uniqueUserIds(rows.map((r) => r.user_id)));

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    displayName: namesById.get(r.user_id) ?? null,
    title: r.title,
    bodyPreview: r.body.length > 80 ? `${r.body.slice(0, 80)}…` : r.body,
    createdAt: r.created_at,
  }));
}

// ─── Certificates ───────────────────────────────────────────────────────

export interface AdminCertificateRow {
  id: string;
  userId: string;
  holderName: string | null;
  wpm: number;
  accuracy: number;
  mode: string;
  certificateCode: string;
  issuedAt: string;
}

export async function listAdminCertificates(limit = 100): Promise<AdminCertificateRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("certificates")
    .select("id, user_id, holder_name, wpm, accuracy, mode, certificate_code, issued_at")
    .order("issued_at", { ascending: false })
    .limit(limit);
  if (error) throw error;

  return (data ?? []).map((r) => ({
    id: r.id,
    userId: r.user_id,
    holderName: r.holder_name ?? null,
    wpm: r.wpm,
    accuracy: r.accuracy,
    mode: r.mode,
    certificateCode: r.certificate_code,
    issuedAt: r.issued_at,
  }));
}

// ─── Game stats ─────────────────────────────────────────────────────────

export interface AdminGameSummaryRow {
  gameKey: string;
  totalPlays: number;
  totalPlayers: number;
  topScore: number;
  topPlayerName: string | null;
}

export async function listAdminGameSummaries(): Promise<AdminGameSummaryRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("game_stats")
    .select("user_id, game_key, played_count, best_score");
  if (error) throw error;

  const rows = data ?? [];
  const byGame = new Map<
    string,
    { totalPlays: number; players: Set<string>; topScore: number; topPlayerId: string | null }
  >();

  for (const row of rows) {
    const key = row.game_key as string;
    const entry = byGame.get(key) ?? {
      totalPlays: 0,
      players: new Set<string>(),
      topScore: 0,
      topPlayerId: null as string | null,
    };
    entry.totalPlays += (row.played_count as number | undefined) ?? 0;
    entry.players.add(row.user_id as string);
    const bestScore = (row.best_score as number | undefined) ?? 0;
    if (bestScore >= entry.topScore) {
      entry.topScore = bestScore;
      entry.topPlayerId = row.user_id as string;
    }
    byGame.set(key, entry);
  }

  const topPlayerIds = uniqueUserIds(Array.from(byGame.values()).map((v) => v.topPlayerId));
  const namesById = await getDisplayNamesById(topPlayerIds);

  return Array.from(byGame.entries())
    .map(([gameKey, entry]) => ({
      gameKey,
      totalPlays: entry.totalPlays,
      totalPlayers: entry.players.size,
      topScore: entry.topScore,
      topPlayerName: entry.topPlayerId ? namesById.get(entry.topPlayerId) ?? null : null,
    }))
    .sort((a, b) => b.totalPlays - a.totalPlays);
}
