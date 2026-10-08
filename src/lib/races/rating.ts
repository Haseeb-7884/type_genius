import type { PlayerRating, RaceConfig, Standing } from "./types";

// Skill ratings for live races (Phase 2, item 6 — docs/PROJECT_PLAN.md).
//
// A standard Elo, generalised to races of 2–5 players by treating every race
// as a set of head-to-head duels: against each opponent you either beat them
// (1), lost to them (0) or drew (0.5), and your change is the average of
// "what happened minus what the ratings predicted", scaled by K. A 1v1 is
// therefore plain Elo, and a 5-player race moves ratings no more than a 1v1
// would. Pure functions only — no timers, storage or network — so the same
// code runs in the browser (guests), in tests, and is mirrored one-to-one by
// supabase/migrations/0008_race_ratings.sql for signed-in players.

export const START_RATING = 1000;
export const MIN_RATING = 100;
export const MAX_RATING = 3000;
/** Until this many rated races, a rating moves faster so it can find its level quickly. */
export const PROVISIONAL_GAMES = 10;
export const K_PROVISIONAL = 40;
export const K_SETTLED = 24;

export const DEFAULT_PLAYER_RATING: PlayerRating = { rating: START_RATING, games: 0 };

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/** Cleans a rating that arrived from another browser or from storage. */
export function sanitizeRating(raw: unknown): PlayerRating {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const rating = typeof r.rating === "number" && Number.isFinite(r.rating) ? r.rating : START_RATING;
  const games = typeof r.games === "number" && Number.isFinite(r.games) ? r.games : 0;
  return {
    rating: clamp(Math.round(rating), MIN_RATING, MAX_RATING),
    games: clamp(Math.round(games), 0, 100000),
  };
}

export function isProvisional(games: number): boolean {
  return games < PROVISIONAL_GAMES;
}

export function kFactor(games: number): number {
  return isProvisional(games) ? K_PROVISIONAL : K_SETTLED;
}

/** Probability-style score the ratings predict for `rating` against `opponent` (0..1). */
export function expectedScore(rating: number, opponent: number): number {
  return 1 / (1 + Math.pow(10, (opponent - rating) / 400));
}

/** One opponent as seen by the player being rated: their rating and the result against them. */
export interface RatedOpponent {
  rating: number;
  /** 1 = I beat them, 0.5 = draw, 0 = they beat me. */
  score: 0 | 0.5 | 1;
}

/** Math.round-compatible half-up rounding (the SQL function mirrors this exactly). */
function roundHalfUp(x: number): number {
  return Math.floor(x + 0.5);
}

export function ratingDelta(me: PlayerRating, opponents: RatedOpponent[]): number {
  if (opponents.length === 0) return 0;
  // Ratings are clamped to the legal range here too (not just when parsed), so
  // an out-of-range number can never skew the maths — the SQL function does the same.
  const mine = clamp(roundHalfUp(me.rating), MIN_RATING, MAX_RATING);
  let surplus = 0;
  for (const o of opponents) {
    surplus += o.score - expectedScore(mine, clamp(roundHalfUp(o.rating), MIN_RATING, MAX_RATING));
  }
  return roundHalfUp((kFactor(me.games) * surplus) / opponents.length);
}

export interface RatingChange {
  before: number;
  after: number;
  delta: number;
  /** Rated races including this one. */
  games: number;
  provisional: boolean;
}

export function applyRating(me: PlayerRating, opponents: RatedOpponent[]): RatingChange {
  const before = sanitizeRating(me).rating;
  const after = clamp(before + ratingDelta(me, opponents), MIN_RATING, MAX_RATING);
  const games = Math.max(0, Math.round(me.games)) + 1;
  return { before, after, delta: after - before, games, provisional: isProvisional(games) };
}

/**
 * Turns final standings into "how did I do against each opponent".
 *
 * Only opponents who actually typed count (a no-show proves nothing). Finishing
 * beats not finishing; two finishers are ordered by time; two players who both
 * ran out of time are a draw, so a stalled race can't swing ratings. Quitting
 * mid-race (`me.left`) forfeits against everyone, so closing the race to dodge
 * a loss is never better than losing. An opponent's disconnect is deliberately
 * NOT a free win for me: each browser infers "left" from its own Presence
 * view, so using it would let two clients both believe they won.
 */
export function opponentsFromStandings(
  meId: string,
  standings: Standing[],
  ratings: Record<string, PlayerRating>
): RatedOpponent[] {
  const me = standings.find((s) => s.id === meId);
  if (!me) return [];
  const out: RatedOpponent[] = [];
  for (const opp of standings) {
    if (opp.id === meId || opp.pos <= 0) continue;
    let score: 0 | 0.5 | 1;
    if (me.left && !me.finished) score = 0;
    else if (me.finished && !opp.finished) score = 1;
    else if (!me.finished && opp.finished) score = 0;
    else if (me.finished && opp.finished) score = me.placement < opp.placement ? 1 : 0;
    else score = 0.5;
    out.push({ rating: sanitizeRating(ratings[opp.id]).rating, score });
  }
  return out;
}

// ── tiers ──────────────────────────────────────────────────────────────────

export interface Tier {
  name: string;
  /** Lowest rating in this tier. */
  min: number;
}

export const TIERS: Tier[] = [
  { name: "Bronze", min: 0 },
  { name: "Silver", min: 1000 },
  { name: "Gold", min: 1200 },
  { name: "Platinum", min: 1400 },
  { name: "Diamond", min: 1600 },
  { name: "Master", min: 1800 },
];

export function tierFor(rating: number): Tier & { index: number; next: Tier | null } {
  let index = 0;
  for (let i = 0; i < TIERS.length; i++) if (rating >= TIERS[i].min) index = i;
  return { ...TIERS[index], index, next: TIERS[index + 1] ?? null };
}

// ── matchmaking search band ────────────────────────────────────────────────

type BandConfig = Pick<RaceConfig, "bandBase" | "bandStep" | "bandStepMs" | "bandOpenMs">;

/**
 * How far apart (in rating) an opponent may be after you've waited `waitedMs`.
 * Starts tight, widens in steps, and becomes "anyone" after bandOpenMs so a
 * small player base never leaves somebody stuck in the lobby forever.
 */
export function searchBand(waitedMs: number, cfg: BandConfig): number {
  if (waitedMs >= cfg.bandOpenMs) return Number.POSITIVE_INFINITY;
  return cfg.bandBase + cfg.bandStep * Math.floor(Math.max(0, waitedMs) / cfg.bandStepMs);
}
