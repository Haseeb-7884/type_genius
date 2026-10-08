import { createClient } from "./client";
import { isSupabaseConfigured } from "./config";
import { getGuestResults, mergeRemoteResults } from "@/lib/typing/guest-storage";
import { getCustomTests, mergeRemoteCustomTests } from "@/lib/storage/custom-tests";
import { getCertificates, mergeRemoteCertificates } from "@/lib/storage/certificates";
import { getAllGameStats, mergeRemoteGameStats, type LocalGameStat } from "@/lib/storage/game-stats";
import { getSettings, mergeRemoteSettings } from "@/lib/storage/settings";
import { xpForGamePlay, xpForRace, xpForResult, xpForResults } from "@/lib/xp";
import type { RaceHistoryEntry } from "@/lib/races/history";
import type { AppSettings, Certificate, CustomTest, TestResult } from "@/lib/types";

// ───────────────────────────────────────────────────────────────────────────
// Everything in this file is the bridge between the local guest-storage
// cache (still the source every component reads from) and Supabase. Two
// jobs:
//
//   1. push*() — fire-and-forget write-through, called by each storage
//      module right after its own local write. Never awaited by a
//      component, never blocks the UI, and every failure is swallowed
//      (matches the existing "Storage unavailable" defensive style
//      throughout this codebase — a sync hiccup should never break the app).
//
//   2. runGuestSync() — the one-time-per-sign-in pass: pushes everything
//      currently local (idempotent upserts, safe to repeat), then pulls
//      everything remote and merges it into local storage. Push-before-pull
//      means the pull always sees this device's own data too, so first
//      login and every later cross-device login go through the exact same
//      code path.
// ───────────────────────────────────────────────────────────────────────────

async function getSignedInUserId(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createClient();
  // getSession() reads the local session (no network round trip) — right
  // for a fire-and-forget helper called after every save/create/delete.
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

function toResultRow(userId: string, r: TestResult) {
  return {
    id: r.id,
    user_id: userId,
    wpm: r.wpm,
    accuracy: r.accuracy,
    net_wpm: r.netWpm,
    duration_seconds: r.durationSeconds,
    mode: r.mode,
    error_map: r.errorMap ?? {},
    is_benchmark: r.isBenchmark ?? false,
    ...(r.createdAt ? { created_at: r.createdAt } : {}),
  };
}

interface ResultRow {
  id: string;
  wpm: number;
  accuracy: number;
  net_wpm: number;
  duration_seconds: number;
  mode: "text" | "words";
  error_map: Record<string, number> | null;
  is_benchmark: boolean;
  created_at: string;
}

function fromResultRow(row: ResultRow): TestResult {
  return {
    id: row.id,
    wpm: row.wpm,
    accuracy: row.accuracy,
    netWpm: row.net_wpm,
    durationSeconds: row.duration_seconds,
    mode: row.mode,
    errorMap: row.error_map ?? {},
    isBenchmark: row.is_benchmark,
    createdAt: row.created_at,
  };
}

/** Fire-and-forget: insert one completed test result. Safe to call more
 * than once for the same result (upsert on id). */
export async function pushResult(result: TestResult): Promise<void> {
  const userId = await getSignedInUserId();
  if (!userId || !result.id) return;
  try {
    const supabase = createClient();
    await supabase.from("results").upsert(toResultRow(userId, result), { onConflict: "id" });
    // Central XP service (src/lib/xp): every signed-in, completed test is
    // one scoring event. The RPCs — not a plain profiles.update() — are
    // what's actually allowed to touch xp/streak_count/last_practiced_at;
    // see 0005_xp_streak_functions.sql for why.
    await supabase.rpc("increment_profile_xp", { p_xp_delta: xpForResult(result) });
    await supabase.rpc("record_practice_activity");
  } catch {
    // Best-effort — the local copy is already saved either way.
  }
}

function toCustomTestRow(userId: string, t: CustomTest) {
  return {
    id: t.id,
    user_id: userId,
    title: t.title,
    body: t.body,
    ...(t.createdAt ? { created_at: t.createdAt } : {}),
    ...(t.updatedAt ? { updated_at: t.updatedAt } : {}),
  };
}

interface CustomTestRow {
  id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
}

function fromCustomTestRow(row: CustomTestRow): CustomTest {
  return { id: row.id, title: row.title, body: row.body, createdAt: row.created_at, updatedAt: row.updated_at };
}

export async function pushCustomTest(test: CustomTest): Promise<void> {
  const userId = await getSignedInUserId();
  if (!userId || !test.id) return;
  try {
    const supabase = createClient();
    await supabase.from("custom_tests").upsert(toCustomTestRow(userId, test), { onConflict: "id" });
  } catch {
    // Best-effort.
  }
}

export async function deleteCustomTestRemote(id: string): Promise<void> {
  const userId = await getSignedInUserId();
  if (!userId) return;
  try {
    const supabase = createClient();
    await supabase.from("custom_tests").delete().eq("id", id);
  } catch {
    // Best-effort.
  }
}

interface CertificateRow {
  id: string;
  result_id: string;
  wpm: number;
  accuracy: number;
  net_wpm: number;
  duration_seconds: number;
  mode: "text" | "words";
  certificate_code: string;
  holder_name: string | null;
  issued_at: string;
}

function fromCertificateRow(row: CertificateRow): Certificate {
  return {
    id: row.id,
    userId: "",
    resultId: row.result_id,
    wpm: row.wpm,
    accuracy: row.accuracy,
    netWpm: row.net_wpm,
    durationSeconds: row.duration_seconds,
    mode: row.mode,
    certificateCode: row.certificate_code,
    holderName: row.holder_name,
    issuedAt: row.issued_at,
  };
}

/** Fire-and-forget: issue a certificate. certificates.result_id has a real
 * foreign key to results.id, so the underlying result is upserted first
 * (idempotent — pushResult() already ran when the test finished, this just
 * guarantees the row exists before the certificate references it). */
export async function pushCertificate(cert: Certificate, sourceResult: TestResult): Promise<void> {
  const userId = await getSignedInUserId();
  if (!userId || !cert.id || !sourceResult.id) return;
  try {
    const supabase = createClient();
    await supabase.from("results").upsert(toResultRow(userId, sourceResult), { onConflict: "id" });
    await supabase.from("certificates").upsert(
      {
        id: cert.id,
        user_id: userId,
        result_id: sourceResult.id,
        wpm: cert.wpm,
        accuracy: cert.accuracy,
        net_wpm: cert.netWpm,
        duration_seconds: cert.durationSeconds,
        mode: cert.mode,
        certificate_code: cert.certificateCode,
        holder_name: cert.holderName ?? null,
        ...(cert.issuedAt ? { issued_at: cert.issuedAt } : {}),
      },
      { onConflict: "id" }
    );
  } catch {
    // Best-effort — the certificate still works locally and is still
    // verifiable in this browser.
  }
}

interface GameStatRow {
  game_key: string;
  played_count: number;
  best_score: number;
  best_combo: number;
  total_score: number;
  last_score: number;
  updated_at: string;
  unlocked_level: number;
}

/**
 * Fire-and-forget: upsert a game's local stats to Supabase. Called from two
 * different situations that must NOT both award XP:
 *   1. recordGameResult() (lib/storage/game-stats.ts), right after an actual
 *      play just finished — pass `awardXp: true` here, this is the one and
 *      only place a game play earns XP.
 *   2. runGuestSync()'s merge pass below, which re-pushes every locally
 *      known game stat on every sign-in just to keep the remote row caught
 *      up — no new play happened, so `awardXp` stays false (the default).
 */
export async function pushGameStat(
  gameKey: string,
  stat: LocalGameStat,
  opts: { awardXp?: boolean } = {}
): Promise<void> {
  const userId = await getSignedInUserId();
  if (!userId) return;
  try {
    const supabase = createClient();
    await supabase.from("game_stats").upsert(
      {
        user_id: userId,
        game_key: gameKey,
        played_count: stat.playedCount,
        best_score: stat.bestScore,
        last_score: stat.lastScore,
        updated_at: stat.updatedAt || new Date().toISOString(),
        unlocked_level: stat.unlockedLevel,
      },
      { onConflict: "user_id,game_key" }
    );
    if (opts.awardXp) {
      // Central XP service (src/lib/xp) — this play's score (not the
      // cumulative best) is what earns XP, so replaying a game keeps paying
      // out rather than only rewarding a new personal best.
      await supabase.rpc("increment_profile_xp", { p_xp_delta: xpForGamePlay(stat.lastScore) });
    }
  } catch {
    // Best-effort.
  }
}

/**
 * Fire-and-forget: record one finished live race for the signed-in player
 * (supabase/migrations/0007_race_results.sql). XP is only paid when the
 * insert actually lands — the (race_id, user_id) unique constraint turns a
 * retried push into a no-op instead of a second payout. Race results go to
 * their own table, never `results`, so self-reported race speeds can't leak
 * into the leaderboard or certificates (see that migration's comment).
 */
export async function pushRaceResult(entry: RaceHistoryEntry, displayName: string): Promise<void> {
  const userId = await getSignedInUserId();
  if (!userId) return;
  try {
    const supabase = createClient();
    const { error } = await supabase.from("race_results").insert({
      race_id: entry.raceId,
      user_id: userId,
      display_name: displayName.slice(0, 40),
      placement: entry.placement,
      player_count: entry.playerCount,
      finished: entry.finished,
      wpm: entry.wpm,
      accuracy: entry.accuracy,
      net_wpm: entry.netWpm,
      finish_ms: entry.finishMs,
      created_at: entry.createdAt,
    });
    if (error) return;
    await supabase.rpc("increment_profile_xp", { p_xp_delta: xpForRace(entry) });
    await supabase.rpc("record_practice_activity");
  } catch {
    // Best-effort — the result is already in this device's local race history.
  }
}

const SETTINGS_COLUMNS: Record<string, string> = {
  highContrast: "high_contrast",
  typingFontSize: "font_size",
  typingHints: "typing_hints",
  soundEnabled: "sound_enabled",
};

/** Fire-and-forget: push a settings (or theme) change to `profiles`. Only
 * the columns actually present in the patch are written. */
export async function pushProfileSettings(
  patch: Partial<AppSettings> & { theme?: "light" | "dark" }
): Promise<void> {
  const userId = await getSignedInUserId();
  if (!userId) return;
  const row: Record<string, string | number | boolean> = {};
  if (patch.theme) row.theme = patch.theme;
  for (const [key, column] of Object.entries(SETTINGS_COLUMNS)) {
    const value = patch[key as keyof AppSettings];
    if (value !== undefined) row[column] = value;
  }
  if (Object.keys(row).length === 0) return;
  try {
    const supabase = createClient();
    await supabase.from("profiles").update(row).eq("id", userId);
  } catch {
    // Best-effort.
  }
}

interface ProfileRow {
  theme: "light" | "dark";
  high_contrast: boolean;
  font_size: number;
  typing_hints: boolean;
  sound_enabled: boolean;
  xp: number;
  streak_count: number;
  last_practiced_at: string | null;
}

/**
 * Runs once per sign-in (see components/auth/auth-sync-provider.tsx): pushes
 * everything currently in local storage, then pulls everything remote and
 * merges it back in. Idempotent — safe to call again on every later
 * sign-in, which is exactly how a second device catches up.
 */
export async function runGuestSync(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const supabase = createClient();

  try {
    // ---- results ---------------------------------------------------------
    const localResults = getGuestResults().filter((r) => r.id);
    if (localResults.length > 0) {
      await supabase
        .from("results")
        .upsert(localResults.map((r) => toResultRow(userId, r)), { onConflict: "id" });
    }
    const { data: resultRows } = await supabase
      .from("results")
      .select("id, wpm, accuracy, net_wpm, duration_seconds, mode, error_map, is_benchmark, created_at")
      .eq("user_id", userId);
    if (resultRows) mergeRemoteResults((resultRows as ResultRow[]).map(fromResultRow));

    // ---- custom tests ------------------------------------------------------
    const localTests = getCustomTests().filter((t) => t.id);
    if (localTests.length > 0) {
      await supabase
        .from("custom_tests")
        .upsert(localTests.map((t) => toCustomTestRow(userId, t)), { onConflict: "id" });
    }
    const { data: testRows } = await supabase
      .from("custom_tests")
      .select("id, title, body, created_at, updated_at")
      .eq("user_id", userId);
    if (testRows) mergeRemoteCustomTests((testRows as CustomTestRow[]).map(fromCustomTestRow));

    // ---- certificates ------------------------------------------------------
    // Only certificates whose source result we can still find locally (and
    // therefore has a real id) can satisfy the result_id foreign key.
    const resultsById = new Map(getGuestResults().map((r) => [r.id, r]));
    const localCerts = getCertificates().filter((c) => c.id && resultsById.has(c.resultId));
    for (const cert of localCerts) {
      const source = resultsById.get(cert.resultId);
      if (source) await pushCertificate(cert, source);
    }
    const { data: certRows } = await supabase
      .from("certificates")
      .select("id, result_id, wpm, accuracy, net_wpm, duration_seconds, mode, certificate_code, holder_name, issued_at")
      .eq("user_id", userId);
    if (certRows) mergeRemoteCertificates((certRows as CertificateRow[]).map(fromCertificateRow));

    // ---- game stats ------------------------------------------------------
    const { data: statRows } = await supabase
      .from("game_stats")
      .select("game_key, played_count, best_score, best_combo, total_score, last_score, updated_at, unlocked_level")
      .eq("user_id", userId);
    const remoteStats: Record<string, LocalGameStat> = {};
    for (const row of (statRows as GameStatRow[] | null) ?? []) {
      remoteStats[row.game_key] = {
        playedCount: row.played_count,
        bestScore: row.best_score,
        lastScore: row.last_score,
        updatedAt: row.updated_at,
        unlockedLevel: row.unlocked_level ?? 1,
      };
    }
    mergeRemoteGameStats(remoteStats);
    // Push anything local that the merge just picked up as the winning side
    // (e.g. this device's best was higher) so the remote row catches up too.
    await Promise.all(
      Object.entries(getAllGameStats()).map(([gameKey, stat]) => pushGameStat(gameKey, stat))
    );

    // ---- profile / settings ------------------------------------------------
    const localSettings = getSettings();
    await pushProfileSettings(localSettings);
    const { data: profileRow } = await supabase
      .from("profiles")
      .select("theme, high_contrast, font_size, typing_hints, sound_enabled, xp, streak_count, last_practiced_at")
      .eq("id", userId)
      .single();
    if (profileRow) {
      const p = profileRow as ProfileRow;
      mergeRemoteSettings({
        highContrast: p.high_contrast,
        typingFontSize: p.font_size,
        typingHints: p.typing_hints,
        soundEnabled: p.sound_enabled,
      });
      if (typeof document !== "undefined" && p.theme) {
        document.documentElement.dataset.theme = p.theme;
        try {
          localStorage.setItem("tg_theme", p.theme);
        } catch {
          // Storage unavailable.
        }
      }

      // One-time backfill: a genuinely fresh profile (never awarded any XP,
      // never practiced) that already has local guest test history
      // predating the account gets that history's XP credited once, so
      // signing up never makes the dashboard's XP number go backwards.
      // Guarded on the profile row's own state rather than a local flag, so
      // it's safe to call on every sign-in — it only ever fires the first
      // time. Scoped to typing-test XP only: local game_stats keep
      // aggregates (best/last score), not a full play history, so there's
      // no exact amount to backfill there without over- or under-crediting.
      if (p.xp === 0 && p.streak_count === 0 && !p.last_practiced_at && localResults.length > 0) {
        const backfillXp = xpForResults(localResults);
        if (backfillXp > 0) {
          await supabase.rpc("increment_profile_xp", { p_xp_delta: backfillXp });
        }
      }
    }
  } catch {
    // Best-effort — a failed sync pass just means this device keeps working
    // off whatever's already local, and tries again on the next sign-in.
  }
}
