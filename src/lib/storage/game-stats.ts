// Guest-mode per-game personal bests, mirroring the shape of the (dormant)
// `game_stats` table minus the account-only userId.

const KEY = "tg_guest_game_stats_v1";

export interface LocalGameStat {
  playedCount: number;
  bestScore: number;
  lastScore: number;
  updatedAt: string;
}

function readAll(): Record<string, LocalGameStat> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getGameStat(gameKey: string): LocalGameStat {
  return readAll()[gameKey] ?? { playedCount: 0, bestScore: 0, lastScore: 0, updatedAt: "" };
}

export function recordGameResult(gameKey: string, score: number): LocalGameStat {
  const all = readAll();
  const prev = all[gameKey] ?? { playedCount: 0, bestScore: 0, lastScore: 0, updatedAt: "" };
  const next: LocalGameStat = {
    playedCount: prev.playedCount + 1,
    bestScore: Math.max(prev.bestScore, score),
    lastScore: score,
    updatedAt: new Date().toISOString(),
  };
  all[gameKey] = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Storage unavailable — this run's stats just won't persist.
  }
  return next;
}
