import { pushGameStat } from "@/lib/supabase/sync";
import { GAME_LEVEL_COUNT } from "@/lib/games/levels";

// Local per-game personal bests, minus the account-only userId. When signed
// in, recordGameResult() pushes the merged (best-of) values to Supabase in
// the background; mergeRemoteGameStats() (called once per sign-in by
// lib/supabase/sync.ts) brings down bests set on another device.

const KEY = "tg_guest_game_stats_v1";

export interface LocalGameStat {
  playedCount: number;
  bestScore: number;
  lastScore: number;
  updatedAt: string;
  /** Highest level unlocked for this game (Per-Game Level Progression —
   * see lib/games/levels.ts). 1 = only the first level is open. */
  unlockedLevel: number;
}

function readAll(): Record<string, LocalGameStat> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    // Back-fill unlockedLevel for stats saved before this field existed.
    for (const stat of Object.values(parsed) as LocalGameStat[]) {
      if (typeof stat.unlockedLevel !== "number") stat.unlockedLevel = 1;
    }
    return parsed;
  } catch {
    return {};
  }
}

export function getGameStat(gameKey: string): LocalGameStat {
  return readAll()[gameKey] ?? { playedCount: 0, bestScore: 0, lastScore: 0, updatedAt: "", unlockedLevel: 1 };
}

/** The level map (components/games/game-level-map.tsx) only needs this
 * one number — a thin wrapper over getGameStat() so callers don't have to
 * know about the rest of the stat shape. */
export function getUnlockedLevel(gameKey: string): number {
  return getGameStat(gameKey).unlockedLevel;
}

/** Every game's local stats, keyed by gameKey — used by the sign-in sync
 * pass (lib/supabase/sync.ts) to push the merged result of
 * mergeRemoteGameStats() back up without reaching into localStorage directly. */
export function getAllGameStats(): Record<string, LocalGameStat> {
  return readAll();
}

/**
 * @param level The level this play was on (1 if the game has no level
 * select, e.g. not yet wired through GameWithLevels). Finishing a play —
 * reaching this function at all, regardless of score — unlocks
 * level + 1, capped at GAME_LEVEL_COUNT; see lib/games/levels.ts for why
 * unlocking isn't score-gated.
 */
export function recordGameResult(gameKey: string, score: number, level = 1): LocalGameStat {
  const all = readAll();
  const prev = all[gameKey] ?? { playedCount: 0, bestScore: 0, lastScore: 0, updatedAt: "", unlockedLevel: 1 };
  const next: LocalGameStat = {
    playedCount: prev.playedCount + 1,
    bestScore: Math.max(prev.bestScore, score),
    lastScore: score,
    updatedAt: new Date().toISOString(),
    unlockedLevel: Math.min(GAME_LEVEL_COUNT, Math.max(prev.unlockedLevel, level + 1)),
  };
  all[gameKey] = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Storage unavailable — this run's stats just won't persist.
  }
  // This is the one real play event — the only pushGameStat() call site
  // that should award XP (see its doc comment in lib/supabase/sync.ts).
  void pushGameStat(gameKey, next, { awardXp: true });
  return next;
}

/** Merges game stats pulled from Supabase into the local cache — used only
 * by the sign-in sync pass (lib/supabase/sync.ts). Takes the best of each
 * side per field so neither device's progress gets overwritten by the
 * other's. */
export function mergeRemoteGameStats(remote: Record<string, LocalGameStat>): void {
  if (typeof window === "undefined") return;
  const all = readAll();
  let changed = false;
  for (const [gameKey, remoteStat] of Object.entries(remote)) {
    const local = all[gameKey];
    if (!local) {
      all[gameKey] = remoteStat;
      changed = true;
      continue;
    }
    const merged: LocalGameStat = {
      playedCount: Math.max(local.playedCount, remoteStat.playedCount),
      bestScore: Math.max(local.bestScore, remoteStat.bestScore),
      lastScore: local.updatedAt >= remoteStat.updatedAt ? local.lastScore : remoteStat.lastScore,
      updatedAt: local.updatedAt >= remoteStat.updatedAt ? local.updatedAt : remoteStat.updatedAt,
      unlockedLevel: Math.max(local.unlockedLevel, remoteStat.unlockedLevel),
    };
    if (
      merged.playedCount !== local.playedCount ||
      merged.bestScore !== local.bestScore ||
      merged.lastScore !== local.lastScore ||
      merged.unlockedLevel !== local.unlockedLevel
    ) {
      all[gameKey] = merged;
      changed = true;
    }
  }
  if (!changed) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Storage unavailable — the merge just won't persist.
  }
}
