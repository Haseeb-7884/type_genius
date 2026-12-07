/**
 * Shared shapes and rules for the public leaderboards (Phase 2, item 7).
 * The ranking itself happens in the database
 * (supabase/migrations/0009_leaderboards.sql) — the numbers below are the
 * same rules, kept here only so the page can explain them. Change both together.
 */

export type BoardKind = "speed" | "race";
export type BoardPeriod = "all" | "month" | "week";

/** How many ranked players one request returns. The page reveals them 25 at a time. */
export const BOARD_LIMIT = 100;
export const ROWS_PER_PAGE = 25;

// ── Who counts (mirrors leaderboard_ranked() in 0009) ──────────────────────
/** A speed entry needs at least this accuracy… */
export const MIN_ACCURACY = 90;
/** …a run at least this long… */
export const MIN_SECONDS = 15;
/** …and a net speed no higher than this (anything above is treated as a glitch or a cheat). */
export const MAX_NET_WPM = 250;
/** A race rating is shown only after this many rated races (before that it's still provisional). */
export const MIN_RANKED_RACES = 5;

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 20;

export interface BoardMeta {
  id: BoardKind;
  label: string;
  /** One line under the tabs. */
  blurb: string;
  /** Header of the main number column. */
  scoreHeader: string;
  /** Header of the second column. */
  detailHeader: string;
  /** Whether the Monthly / Weekly tabs apply. */
  hasPeriods: boolean;
}

export const BOARDS: readonly BoardMeta[] = [
  {
    id: "speed",
    label: "Typing speed",
    blurb: `Each player's best net WPM (speed after subtracting mistakes). Only verified standard and benchmark tests count — typed by hand, ${MIN_SECONDS}+ seconds, ${MIN_ACCURACY}%+ accuracy.`,
    scoreHeader: "Net WPM",
    detailHeader: "Accuracy",
    hasPeriods: true,
  },
  {
    id: "race",
    label: "Race rating",
    blurb: `Skill rating from live races. You appear after ${MIN_RANKED_RACES} rated races.`,
    scoreHeader: "Rating",
    detailHeader: "Rated races",
    hasPeriods: false,
  },
];

export interface PeriodMeta {
  id: BoardPeriod;
  label: string;
  hint: string;
}

export const PERIODS: readonly PeriodMeta[] = [
  { id: "all", label: "All-time", hint: "every run ever" },
  { id: "month", label: "Monthly", hint: "the last 30 days" },
  { id: "week", label: "Weekly", hint: "the last 7 days" },
];

export interface BoardRow {
  rank: number;
  nickname: string;
  /** ISO 3166-1 alpha-2 code. */
  country: string;
  /** Net WPM (speed board) or rating (race board). */
  score: number;
  /** Accuracy % (speed board) or rated races (race board). */
  detail: number;
  achievedAt: string;
  /** True for the signed-in viewer's own entry. */
  isMe: boolean;
}

export interface BoardPage {
  rows: BoardRow[];
  /** Everyone ranked in this scope — can exceed rows.length. */
  total: number;
}

export interface MyRank {
  rank: number;
  score: number;
  detail: number;
  total: number;
}

export interface CountryCount {
  country: string;
  players: number;
}

/** The signed-in player's own leaderboard settings. */
export interface LeaderboardProfile {
  optedIn: boolean;
  nickname: string | null;
  country: string | null;
}

export type LeaderboardErrorCode =
  | "unavailable"
  | "not_signed_in"
  | "invalid_name"
  | "reserved_name"
  | "invalid_country"
  | "failed";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: LeaderboardErrorCode };

export function errorMessage(code: LeaderboardErrorCode): string {
  switch (code) {
    case "unavailable":
      return "The leaderboard isn't available right now. Please try again in a moment.";
    case "not_signed_in":
      return "Please sign in to do that.";
    case "invalid_name":
      return `Use ${NICKNAME_MIN}–${NICKNAME_MAX} characters, with at least one letter or number and no symbols like < or >.`;
    case "reserved_name":
      return "That nickname is reserved. Please pick another one.";
    case "invalid_country":
      return "Pick your country from the list.";
    default:
      return "Something went wrong. Please try again.";
  }
}
