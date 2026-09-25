import type { TestResult } from "@/lib/types";

// Single source of truth for how XP amounts are calculated. Nothing outside
// this file should compute an XP number directly — lib/supabase/sync.ts
// (the only place that actually awards XP, via the increment_profile_xp
// RPC) and dashboard-client.tsx (guest-mode display) both call into these
// functions instead of duplicating the formula.

/**
 * XP earned from one completed typing test. Documented, not hidden: a fast,
 * accurate run is worth more, but every completed run earns something.
 * (This is the dashboard's original formula, unchanged — moved here so it's
 * shared instead of duplicated.)
 */
export function xpForResult(result: Pick<TestResult, "wpm" | "accuracy">): number {
  return Math.round(result.wpm / 5) + Math.round(result.accuracy / 10);
}

export function xpForResults(results: Pick<TestResult, "wpm" | "accuracy">[]): number {
  return results.reduce((sum, r) => sum + xpForResult(r), 0);
}

/**
 * XP earned from one arcade game play. Games award raw in-game points per
 * word/sequence/answer (tens to low hundreds), a different scale than the
 * WPM/accuracy-derived typing-test formula above, so this scales a play's
 * score down to keep both feeding the same account-wide XP total at a
 * comparable rate. Every finished round earns at least 1 XP.
 */
export function xpForGamePlay(score: number): number {
  return Math.max(1, Math.round(Math.max(0, score) / 5));
}
