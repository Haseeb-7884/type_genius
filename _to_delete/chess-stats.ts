// Guest-mode chess results. Chess doesn't fit the arcade games' numeric
// "score" model (lib/storage/game-stats.ts), so it gets its own small
// win/loss/draw tally, broken down by difficulty.

import type { ChessDifficulty } from "@/lib/games/chess-engine";

const KEY = "tg_guest_chess_stats_v1";

export interface ChessDifficultyStat {
  wins: number;
  losses: number;
  draws: number;
}

export type ChessStats = Record<ChessDifficulty, ChessDifficultyStat>;

const EMPTY_STAT: ChessDifficultyStat = { wins: 0, losses: 0, draws: 0 };

function emptyStats(): ChessStats {
  return { Easy: { ...EMPTY_STAT }, Medium: { ...EMPTY_STAT }, Hard: { ...EMPTY_STAT } };
}

export function getChessStats(): ChessStats {
  if (typeof window === "undefined") return emptyStats();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyStats();
    const parsed = JSON.parse(raw) as Partial<ChessStats>;
    return {
      Easy: { ...EMPTY_STAT, ...parsed.Easy },
      Medium: { ...EMPTY_STAT, ...parsed.Medium },
      Hard: { ...EMPTY_STAT, ...parsed.Hard },
    };
  } catch {
    return emptyStats();
  }
}

export function recordChessResult(difficulty: ChessDifficulty, outcome: "win" | "loss" | "draw"): ChessStats {
  const stats = getChessStats();
  const key = outcome === "win" ? "wins" : outcome === "loss" ? "losses" : "draws";
  stats[difficulty] = { ...stats[difficulty], [key]: stats[difficulty][key] + 1 };
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch {
    // Storage unavailable — this result just won't persist.
  }
  return stats;
}
