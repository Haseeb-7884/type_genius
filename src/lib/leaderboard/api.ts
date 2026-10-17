import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isCountryCode } from "./countries";
import {
  BOARD_LIMIT,
  type ApiResult,
  type BoardKind,
  type BoardPage,
  type BoardPeriod,
  type BoardRow,
  type CountryCount,
  type LeaderboardErrorCode,
  type LeaderboardProfile,
  type MyRank,
} from "./types";

// Every call here is a thin wrapper over a database function from
// 0009_leaderboards.sql. None of them throws: a failure comes back as
// { ok: false, error } so the page can show a message instead of crashing
// (offline, migration not run yet, signed out…).

function toErrorCode(error: { message?: string; code?: string } | null | undefined): LeaderboardErrorCode {
  const message = error?.message ?? "";
  if (message.includes("invalid_name")) return "invalid_name";
  if (message.includes("reserved_name")) return "reserved_name";
  if (message.includes("invalid_country")) return "invalid_country";
  if (message.includes("not_signed_in") || error?.code === "28000") return "not_signed_in";
  // 42883 / PGRST202: function missing; 42703: column missing; 42P01 / PGRST205: table missing.
  // All mean "migration 0009 hasn't been run on this project yet".
  if (["42883", "PGRST202", "42703", "42P01", "PGRST205"].includes(error?.code ?? "")) return "unavailable";
  if (error?.code === "42501") return "not_signed_in";
  return "failed";
}

const UNAVAILABLE: { ok: false; error: LeaderboardErrorCode } = { ok: false, error: "unavailable" };

interface BoardRowRaw {
  rank: number | string;
  nickname: string;
  country: string;
  score: number;
  detail: number;
  achieved_at: string;
  is_me: boolean;
  total: number | string;
}

/** The top of one board. `country` null = worldwide. Period is ignored by the race board. */
export async function fetchBoard(board: BoardKind, period: BoardPeriod, country: string | null): Promise<ApiResult<BoardPage>> {
  if (!isSupabaseConfigured()) return UNAVAILABLE;
  try {
    const { data, error } = await createClient().rpc("get_leaderboard", {
      p_board: board,
      p_period: period,
      p_country: country,
      p_limit: BOARD_LIMIT,
      p_offset: 0,
    });
    if (error) return { ok: false, error: toErrorCode(error) };
    const raw = (data ?? []) as BoardRowRaw[];
    const rows: BoardRow[] = raw.map((r) => ({
      rank: Number(r.rank),
      nickname: r.nickname,
      country: r.country,
      score: Number(r.score),
      detail: Number(r.detail),
      achievedAt: r.achieved_at,
      isMe: Boolean(r.is_me),
    }));
    return { ok: true, data: { rows, total: raw.length > 0 ? Number(raw[0].total) : 0 } };
  } catch {
    return { ok: false, error: "failed" };
  }
}

/** The signed-in viewer's own place on a board, or null when they aren't on it. */
export async function fetchMyRank(board: BoardKind, period: BoardPeriod, country: string | null): Promise<ApiResult<MyRank | null>> {
  if (!isSupabaseConfigured()) return UNAVAILABLE;
  try {
    const { data, error } = await createClient().rpc("get_my_leaderboard_rank", {
      p_board: board,
      p_period: period,
      p_country: country,
    });
    if (error) return { ok: false, error: toErrorCode(error) };
    const row = ((data ?? []) as { rank: number | string; score: number; detail: number; total: number | string }[])[0];
    return {
      ok: true,
      data: row ? { rank: Number(row.rank), score: Number(row.score), detail: Number(row.detail), total: Number(row.total) } : null,
    };
  } catch {
    return { ok: false, error: "failed" };
  }
}

/** Countries that have at least one ranked player on a board, most players first. */
export async function fetchBoardCountries(board: BoardKind, period: BoardPeriod): Promise<ApiResult<CountryCount[]>> {
  if (!isSupabaseConfigured()) return UNAVAILABLE;
  try {
    const { data, error } = await createClient().rpc("get_leaderboard_countries", { p_board: board, p_period: period });
    if (error) return { ok: false, error: toErrorCode(error) };
    const rows = ((data ?? []) as { country: string; players: number | string }[]).map((r) => ({
      country: r.country,
      players: Number(r.players),
    }));
    return { ok: true, data: rows };
  } catch {
    return { ok: false, error: "failed" };
  }
}

/** The signed-in player's own leaderboard settings (read from their own profile row). */
export async function fetchLeaderboardProfile(): Promise<ApiResult<LeaderboardProfile>> {
  if (!isSupabaseConfigured()) return UNAVAILABLE;
  try {
    const { data, error } = await createClient()
      .from("profiles")
      .select("leaderboard_opt_in, leaderboard_name, country")
      .maybeSingle();
    if (error) return { ok: false, error: toErrorCode(error) };
    return {
      ok: true,
      data: {
        optedIn: Boolean(data?.leaderboard_opt_in),
        nickname: data?.leaderboard_name ?? null,
        country: isCountryCode(data?.country) ? data.country : null,
      },
    };
  } catch {
    return { ok: false, error: "failed" };
  }
}

/** Joins, edits or leaves. Joining needs a valid nickname and country (checked again by the database). */
export async function saveLeaderboardProfile(optIn: boolean, nickname: string, country: string): Promise<ApiResult<LeaderboardProfile>> {
  if (!isSupabaseConfigured()) return UNAVAILABLE;
  try {
    const { data, error } = await createClient().rpc("set_leaderboard_profile", {
      p_opt_in: optIn,
      p_name: nickname,
      p_country: country,
    });
    if (error) return { ok: false, error: toErrorCode(error) };
    const row = ((data ?? []) as { opted_in: boolean; nickname: string | null; country_code: string | null }[])[0];
    return {
      ok: true,
      data: {
        optedIn: Boolean(row?.opted_in),
        nickname: row?.nickname ?? null,
        country: isCountryCode(row?.country_code) ? row.country_code : null,
      },
    };
  } catch {
    return { ok: false, error: "failed" };
  }
}
