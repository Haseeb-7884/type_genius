import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { pushRaceResult } from "@/lib/supabase/sync";
import { takeRaceProof } from "@/lib/anticheat/race-proof";
import type { ResultVerdict } from "@/lib/anticheat/verdict";
import type { RaceOutcome } from "./types";

// Per-device race history (localStorage, same guest-first model as
// lib/typing/guest-storage.ts) plus, for signed-in players, the same rows
// in Supabase's race_results table so history follows the account.

const KEY = "tg_guest_race_history_v1";
const MAX_ENTRIES = 100;

export interface RaceHistoryEntry {
  raceId: string;
  placement: number;
  playerCount: number;
  finished: boolean;
  wpm: number;
  accuracy: number;
  netWpm: number;
  finishMs: number | null;
  createdAt: string;
}

export interface RaceSummary {
  races: number;
  wins: number;
  podiums: number;
  bestWpm: number;
  avgWpm: number;
  avgAccuracy: number;
}

function isEntry(value: unknown): value is RaceHistoryEntry {
  if (!value || typeof value !== "object") return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.raceId === "string" &&
    typeof e.placement === "number" &&
    typeof e.playerCount === "number" &&
    typeof e.wpm === "number" &&
    typeof e.accuracy === "number" &&
    typeof e.createdAt === "string"
  );
}

export function getLocalRaceHistory(): RaceHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
  } catch {
    return [];
  }
}

/** Newest first, one entry per race. */
export function mergeRaceHistory(...lists: RaceHistoryEntry[][]): RaceHistoryEntry[] {
  const byRace = new Map<string, RaceHistoryEntry>();
  for (const list of lists) for (const entry of list) if (!byRace.has(entry.raceId)) byRace.set(entry.raceId, entry);
  return [...byRace.values()].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, MAX_ENTRIES);
}

/**
 * Saves a finished race locally and (signed in) to Supabase. Returns the saved
 * entry at once, plus `submitted`: it resolves (never rejects) with the
 * server's verdict once the account has seen the race. The rating update waits
 * for it, because a rating gain needs a verified result for the same race.
 */
export function recordRace(
  outcome: RaceOutcome,
  displayName: string
): { entry: RaceHistoryEntry; submitted: Promise<ResultVerdict> } {
  const entry: RaceHistoryEntry = {
    raceId: outcome.raceId,
    placement: outcome.placement,
    playerCount: outcome.playerCount,
    finished: outcome.finished,
    wpm: outcome.wpm,
    accuracy: outcome.accuracy,
    netWpm: outcome.netWpm,
    finishMs: outcome.finishMs,
    createdAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(mergeRaceHistory([entry], getLocalRaceHistory())));
  } catch {
    // Storage unavailable — this race just won't show up in local history.
  }
  return { entry, submitted: pushRaceResult(entry, displayName, takeRaceProof(outcome.raceId)) };
}

interface RaceRow {
  race_id: string;
  placement: number;
  player_count: number;
  finished: boolean;
  wpm: number;
  accuracy: number;
  net_wpm: number;
  finish_ms: number | null;
  created_at: string;
}

/** The signed-in player's saved races (RLS scopes the query to their own
 * rows). Empty for guests, when unconfigured, or on any error. */
export async function fetchRemoteRaceHistory(): Promise<RaceHistoryEntry[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = createClient();
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return [];
    const { data, error } = await supabase
      .from("race_results")
      .select("race_id, placement, player_count, finished, wpm, accuracy, net_wpm, finish_ms, created_at")
      .order("created_at", { ascending: false })
      .limit(MAX_ENTRIES);
    if (error || !data) return [];
    return (data as RaceRow[]).map((r) => ({
      raceId: r.race_id,
      placement: r.placement,
      playerCount: r.player_count,
      finished: r.finished,
      wpm: r.wpm,
      accuracy: r.accuracy,
      netWpm: r.net_wpm,
      finishMs: r.finish_ms,
      createdAt: r.created_at,
    }));
  } catch {
    return [];
  }
}

export function summarizeRaces(entries: RaceHistoryEntry[]): RaceSummary {
  const finished = entries.filter((e) => e.finished);
  const avg = (values: number[]) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0);
  return {
    races: entries.length,
    wins: entries.filter((e) => e.finished && e.placement === 1).length,
    podiums: entries.filter((e) => e.finished && e.placement <= 3).length,
    bestWpm: finished.reduce((best, e) => Math.max(best, e.wpm), 0),
    avgWpm: avg(finished.map((e) => e.wpm)),
    avgAccuracy: avg(finished.map((e) => e.accuracy)),
  };
}
