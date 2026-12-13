import { getCloudinaryConfig } from "@/lib/cloudinary/config";
import { countAssets, getCloudinaryUsage, type CloudinaryUsage } from "@/lib/cloudinary/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Reads for /admin/assets (Asset Management): how Cloudinary and Supabase are
// doing. Nothing here throws: each side reports its own status, so one being
// down or not set up never hides the other.

// ─── Cloudinary ─────────────────────────────────────────────────────────────

export interface CloudinaryOverview {
  state: "off" | "ok" | "error";
  cloudName: string | null;
  error: string | null;
  usage: CloudinaryUsage | null;
  siteFiles: number | null;
  sitePdfs: number | null;
  siteImages: number | null;
  accountFiles: number | null;
}

const message = (reason: unknown) => (reason instanceof Error ? reason.message : "Request failed.");

export async function getCloudinaryOverview(): Promise<CloudinaryOverview> {
  const config = getCloudinaryConfig();
  if (!config) {
    return { state: "off", cloudName: null, error: null, usage: null, siteFiles: null, sitePdfs: null, siteImages: null, accountFiles: null };
  }

  const [usage, siteFiles, sitePdfs, accountFiles] = await Promise.allSettled([
    getCloudinaryUsage(),
    countAssets("site", "all"),
    countAssets("site", "pdf"),
    countAssets("all", "all"),
  ]);

  const value = <T,>(r: PromiseSettledResult<T>): T | null => (r.status === "fulfilled" ? r.value : null);
  const all = [usage, siteFiles, sitePdfs, accountFiles];
  const failed = all.find((r): r is PromiseRejectedResult => r.status === "rejected");
  const nothingWorked = all.every((r) => r.status === "rejected");

  const files = value(siteFiles);
  const pdfs = value(sitePdfs);
  const usageValue = value(usage);
  return {
    state: nothingWorked ? "error" : "ok",
    cloudName: config.cloudName,
    error: nothingWorked && failed ? message(failed.reason) : null,
    usage: usageValue,
    siteFiles: files,
    sitePdfs: pdfs,
    siteImages: files !== null && pdfs !== null ? Math.max(0, files - pdfs) : null,
    accountFiles: value(accountFiles) ?? usageValue?.objects ?? null,
  };
}

// ─── Supabase ───────────────────────────────────────────────────────────────

export const SUPABASE_TABLES = [
  { table: "profiles", label: "Accounts" },
  { table: "results", label: "Typing results" },
  { table: "certificates", label: "Certificates" },
  { table: "custom_tests", label: "Custom tests" },
  { table: "game_stats", label: "Game scores" },
  { table: "race_results", label: "Race results" },
  { table: "blog_posts", label: "Blog posts" },
  { table: "analytics_events", label: "Visit events" },
] as const;

export interface StorageStats {
  dbBytes: number | null;
  buckets: { name: string; objects: number; bytes: number }[];
  tables: { name: string; bytes: number }[];
}

const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : Number.isFinite(Number(v)) ? Number(v) : 0);

/** Pure: what admin_storage_stats() (0014_asset_stats.sql) returned. */
export function parseStorageStats(raw: unknown): StorageStats {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as Record<string, unknown>[]) : []);
  return {
    dbBytes: r.db_bytes === undefined || r.db_bytes === null ? null : num(r.db_bytes),
    buckets: list(r.buckets).map((b) => ({ name: String(b.name ?? ""), objects: num(b.objects), bytes: num(b.bytes) })).filter((b) => b.name),
    tables: list(r.tables).map((t) => ({ name: String(t.name ?? ""), bytes: num(t.bytes) })).filter((t) => t.name),
  };
}

export interface SupabaseOverview {
  state: "ok" | "error" | "off";
  error: string | null;
  host: string | null;
  latencyMs: number | null;
  tables: { table: string; label: string; count: number | null }[];
  /** Names of the Storage buckets (null if they could not be listed). */
  buckets: { name: string; isPublic: boolean; objects: number | null; bytes: number | null }[] | null;
  /** Database size and per-table sizes; null until migration 0014 has been run. */
  stats: StorageStats | null;
}

function hostOf(url: string | undefined): string | null {
  try {
    return url ? new URL(url).host : null;
  } catch {
    return null;
  }
}

export async function getSupabaseOverview(): Promise<SupabaseOverview> {
  const host = hostOf(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const empty = SUPABASE_TABLES.map((t) => ({ ...t, count: null as number | null }));
  let supabase: ReturnType<typeof createAdminClient>;
  try {
    supabase = createAdminClient();
  } catch (err) {
    return { state: "off", error: message(err), host, latencyMs: null, tables: empty, buckets: null, stats: null };
  }

  const started = Date.now();
  const counts = await Promise.all(
    SUPABASE_TABLES.map(async ({ table, label }) => {
      try {
        const { count, error } = await supabase
          .from(table)
          .select("*", { count: table === "analytics_events" ? "estimated" : "exact", head: true });
        return { table, label, count: error ? null : (count ?? 0), error: error?.message ?? null };
      } catch (err) {
        return { table, label, count: null, error: message(err) };
      }
    })
  );
  const latencyMs = Date.now() - started;

  // Accounts is the one table that must exist; if even that fails the connection is the problem.
  const accounts = counts.find((c) => c.table === "profiles");
  const connectionError = accounts?.error && counts.every((c) => c.error) ? accounts.error : null;

  const [statsRes, bucketsRes] = await Promise.allSettled([supabase.rpc("admin_storage_stats"), supabase.storage.listBuckets()]);

  let stats: StorageStats | null = null;
  if (statsRes.status === "fulfilled" && !statsRes.value.error && statsRes.value.data) stats = parseStorageStats(statsRes.value.data);

  let buckets: SupabaseOverview["buckets"] = null;
  if (bucketsRes.status === "fulfilled" && !bucketsRes.value.error && Array.isArray(bucketsRes.value.data)) {
    buckets = bucketsRes.value.data.map((b) => {
      const s = stats?.buckets.find((x) => x.name === b.name);
      return { name: b.name, isPublic: Boolean(b.public), objects: stats ? (s?.objects ?? 0) : null, bytes: stats ? (s?.bytes ?? 0) : null };
    });
  }

  return {
    state: connectionError ? "error" : "ok",
    error: connectionError,
    host,
    latencyMs,
    tables: counts.map(({ table, label, count }) => ({ table, label, count })),
    buckets,
    stats,
  };
}
