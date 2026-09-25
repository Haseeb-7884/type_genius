// Central level table for TypeGenius's account-wide XP system (Phase 1,
// item 2 — see docs/PROJECT_PLAN.md). A level is always DERIVED from
// cumulative XP (profiles.xp) — there is no separate "level" column in the
// database, so a level can never drift out of sync with the XP that earned
// it. This file is the only place the thresholds/titles live; every UI
// surface calls getLevelProgress() instead of re-deriving levels itself.

export interface LevelDefinition {
  /** 1-indexed. Levels must stay sorted ascending with level 1 at xpRequired 0. */
  level: number;
  /** Cumulative XP required to reach this level. */
  xpRequired: number;
  title: string;
}

export const XP_LEVELS: LevelDefinition[] = [
  { level: 1, xpRequired: 0, title: "Newcomer" },
  { level: 2, xpRequired: 50, title: "Keystroker" },
  { level: 3, xpRequired: 120, title: "Typist" },
  { level: 4, xpRequired: 220, title: "Quick Fingers" },
  { level: 5, xpRequired: 350, title: "Rhythm Typist" },
  { level: 6, xpRequired: 520, title: "Keyboard Cadet" },
  { level: 7, xpRequired: 730, title: "Word Warrior" },
  { level: 8, xpRequired: 1000, title: "Speed Runner" },
  { level: 9, xpRequired: 1320, title: "Precision Pro" },
  { level: 10, xpRequired: 1700, title: "Flow Master" },
  { level: 11, xpRequired: 2150, title: "Typing Ace" },
  { level: 12, xpRequired: 2680, title: "Elite Typist" },
  { level: 13, xpRequired: 3300, title: "Keystroke Champion" },
  { level: 14, xpRequired: 4020, title: "Velocity Veteran" },
  { level: 15, xpRequired: 4850, title: "Typing Virtuoso" },
  { level: 16, xpRequired: 5800, title: "Grandmaster Typist" },
  { level: 17, xpRequired: 6900, title: "Keyboard Legend" },
  { level: 18, xpRequired: 8150, title: "Typing Icon" },
  { level: 19, xpRequired: 9600, title: "Mythic Typist" },
  { level: 20, xpRequired: 11300, title: "TypeGenius" },
];

export interface LevelProgress {
  level: number;
  title: string;
  xp: number;
  /** XP earned since the start of the current level. */
  xpIntoLevel: number;
  /** XP needed to go from the current level to the next one. null at max level. */
  xpForNextLevel: number | null;
  /** 0–100. Always 100 at max level. */
  progressPercent: number;
  isMaxLevel: boolean;
}

/**
 * Resolves total account XP into a level, title and progress toward the
 * next level. Pure function, no I/O — safe to call from both client and
 * server code (dashboard, account section, admin pages).
 */
export function getLevelProgress(xp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(xp || 0));

  let current = XP_LEVELS[0];
  let next: LevelDefinition | null = null;
  for (const def of XP_LEVELS) {
    if (def.xpRequired <= safeXp) {
      current = def;
    } else {
      next = def;
      break;
    }
  }

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      xp: safeXp,
      xpIntoLevel: safeXp - current.xpRequired,
      xpForNextLevel: null,
      progressPercent: 100,
      isMaxLevel: true,
    };
  }

  const span = next.xpRequired - current.xpRequired;
  const into = safeXp - current.xpRequired;
  return {
    level: current.level,
    title: current.title,
    xp: safeXp,
    xpIntoLevel: into,
    xpForNextLevel: span,
    progressPercent: span > 0 ? Math.min(100, Math.round((into / span) * 100)) : 100,
    isMaxLevel: false,
  };
}
