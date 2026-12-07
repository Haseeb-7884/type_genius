import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { applyRating, isProvisional, MAX_RATING, MIN_RATING, sanitizeRating, START_RATING, type RatingChange } from "./rating";
import type { RaceOutcome } from "./types";

// Where a player's skill rating lives. Same guest-first model as the rest of
// the app (lib/races/history.ts): everyone has a rating on this device
// (localStorage); signed-in players additionally have one on their account
// (supabase/migrations/0008_race_ratings.sql), which wins while it's readable
// so the rating follows them to every device.
//
// A guest's device rating is NOT copied into a new account: the account
// rating starts at the usual 1000, because a number from localStorage could
// be edited to anything. Signing up is a fresh start, and ~10 provisional
// races find your level again.

const KEY = "tg_guest_race_rating_v1";

export interface StoredRating {
  rating: number;
  games: number;
  /** Highest rating ever reached. */
  peak: number;
}

export type SavedRatingChange = RatingChange & {
  /** False when the account couldn't be updated (offline, migration not run) — the change still applies on this device. */
  saved: boolean;
  /** The account refused the change because the race itself wasn't verified (lib/anticheat). */
  unverified?: boolean;
};

export const FRESH_RATING: StoredRating = { rating: START_RATING, games: 0, peak: START_RATING };

function toStored(raw: unknown): StoredRating {
  const { rating, games } = sanitizeRating(raw);
  const p = (raw && typeof raw === "object" ? (raw as Record<string, unknown>).peak : undefined) as unknown;
  const peak = typeof p === "number" && Number.isFinite(p) ? Math.min(MAX_RATING, Math.max(MIN_RATING, Math.round(p))) : rating;
  return { rating, games, peak: Math.max(peak, rating) };
}

export function getLocalRating(): StoredRating {
  if (typeof window === "undefined") return { ...FRESH_RATING };
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? toStored(JSON.parse(raw)) : { ...FRESH_RATING };
  } catch {
    return { ...FRESH_RATING };
  }
}

export function saveLocalRating(value: StoredRating): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Storage unavailable — the rating just won't survive a reload.
  }
}

/** The signed-in player's saved rating: a fresh one if they've never been rated,
 * null when it can't be read (signed out, offline, migration not run yet). */
export async function fetchRemoteRating(): Promise<StoredRating | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = createClient();
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return null;
    const { data, error } = await supabase.from("race_ratings").select("rating, games, peak_rating").maybeSingle();
    if (error) return null;
    if (!data) return { ...FRESH_RATING };
    return toStored({ rating: data.rating, games: data.games, peak: data.peak_rating });
  } catch {
    return null;
  }
}

/** Applies one race on the server. Null when it didn't go through. */
async function applyRemoteRating(outcome: RaceOutcome): Promise<RatingChange | null> {
  if (!isSupabaseConfigured() || outcome.opponents.length === 0) return null;
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("apply_race_rating", {
      p_race_id: outcome.raceId,
      p_opponents: outcome.opponents,
    });
    const row = Array.isArray(data) ? (data[0] as Record<string, unknown> | undefined) : undefined;
    if (error || !row) return null;
    const { before_rating: before, after_rating: after, rating_delta: delta, total_games: games } = row;
    if (![before, after, delta, games].every((n) => typeof n === "number" && Number.isFinite(n))) return null;
    return {
      before: before as number,
      after: after as number,
      delta: delta as number,
      games: games as number,
      provisional: isProvisional(games as number),
    };
  } catch {
    return null;
  }
}

/**
 * Turns one finished race into a rating change and stores it. Signed in →
 * the server applies it (authoritative); guests, or a failed server call →
 * the same maths run locally so the player still sees and keeps their result.
 * Returns the new stored rating alongside the change.
 */
export async function commitRating(
  outcome: RaceOutcome,
  signedIn: boolean,
  current: StoredRating,
  /** True when the race result wasn't verified: a gain is then kept off the account. */
  raceUnverified = false
): Promise<{ change: SavedRatingChange; next: StoredRating; onAccount: boolean }> {
  if (signedIn && raceUnverified && applyRating(outcome.rating, outcome.opponents).delta > 0) {
    // The account only accepts a rating GAIN from a verified race (0010), so
    // an unverified win changes nothing — here or on the account.
    const unchanged: RatingChange = {
      before: current.rating,
      after: current.rating,
      delta: 0,
      games: current.games,
      provisional: isProvisional(current.games),
    };
    return { change: { ...unchanged, saved: false, unverified: true }, next: current, onAccount: true };
  }
  if (signedIn) {
    const remote = await applyRemoteRating(outcome);
    if (remote) {
      const next = { rating: remote.after, games: remote.games, peak: Math.max(current.peak, remote.after) };
      return { change: { ...remote, saved: true }, next, onAccount: true };
    }
  }
  const local = applyRating(outcome.rating, outcome.opponents);
  const next = { rating: local.after, games: local.games, peak: Math.max(current.peak, local.after) };
  saveLocalRating(next);
  return { change: { ...local, saved: !signedIn }, next, onAccount: false };
}
