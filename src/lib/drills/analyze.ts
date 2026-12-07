import { totalAttempts, type Cell, type DrillStats } from "./stats";

/**
 * Turns a student's counters (see stats.ts) into a ranked list of weak spots:
 * keys, letter pairs and whole words that they miss more often, or type more
 * slowly, than their own average.
 *
 * Everything is compared with the student's OWN baseline, never with a fixed
 * "good typist" number, so a slow-but-accurate typist and a fast-but-sloppy one
 * both get drills that fit them. Small samples are pulled towards the baseline
 * (a key missed 2 times in 3 is not yet "your worst key").
 */

/** Fewest attempts before an entry may be called a weak spot. */
export const MIN_ATTEMPTS = { keys: 12, pairs: 5, words: 3 } as const;
/** Key presses needed before Smart Practice trusts its picture of you. */
export const READY_ATTEMPTS = 150;

/** How many "average" attempts / latency samples each entry is blended with. */
const PRIOR_ATTEMPTS = 20;
const PRIOR_SAMPLES = 6;
/** Score (error points + slowness points) at which an entry counts as weak. */
const WEAK_SCORE = 2.5;
/** Each 10% slower than your average letter speed is worth 0.6 points, up to +150%. */
const SLOW_POINTS = 6;
const SLOW_CAP = 1.5;
/** Longest lists kept per table. */
const KEEP = { keys: 8, pairs: 10, words: 10 } as const;

export type TargetKind = "key" | "pair" | "word";

export interface Weakness {
  kind: TargetKind;
  /** Stable id: the character, the two characters, or the word. */
  id: string;
  /** What to show: the key (space spelled out), the pair, the word. */
  label: string;
  attempts: number;
  errors: number;
  /** Share of attempts that were mistakes, 0–100, whole number. */
  errorPct: number;
  /** Average milliseconds per letter, or null when there is no timing yet. */
  avgMs: number | null;
  /** The same speed as words per minute (5 letters = 1 word), or null. */
  wpm: number | null;
  /** Higher = worse. Only entries at or above the weak line are listed. */
  score: number;
  cause: "accuracy" | "speed" | "both";
}

export interface Analysis {
  /** True once there is enough typing to build real drills from. */
  ready: boolean;
  /** Key presses counted so far. */
  attempts: number;
  /** Your overall mistake rate on single keys, 0–100 with one decimal. */
  baseErrorPct: number;
  /** Your overall letter speed (ms per key), or null. */
  baseMs: number | null;
  baseWpm: number | null;
  keys: Weakness[];
  pairs: Weakness[];
  words: Weakness[];
  /**
   * Letters typed too rarely to judge (a, b … z with fewer than MIN_ATTEMPTS.keys tries), the ones
   * that already slipped first. Drills slip a few words with these in so the picture fills in —
   * q, x, z and j hardly ever show up in ordinary text.
   */
  probes: string[];
  /** The same for everyday letter pairs (th, er, in…) with fewer than MIN_ATTEMPTS.pairs tries. */
  pairProbes: string[];
}

/** The most common letter pairs in English, most common first. */
const COMMON_PAIRS =
  "th he in er an re on at en nd ti es or te of ed is it al ar st to nt ng se ha as ou io le ve co me de hi ri ro ic ne ea ra ce li ch ll be ma si om ur".split(
    " "
  );

const round1 = (x: number) => Math.round(x * 10) / 10;

function sum(cells: Iterable<Cell>, i: 0 | 1 | 2 | 3): number {
  let s = 0;
  for (const c of cells) s += c[i];
  return s;
}

/** ASCII keys a student can actually drill (no space, no accented letters). */
function drillableKey(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return ch.length === 1 && code >= 33 && code <= 126;
}

function score(
  cell: Cell,
  baseErr: number,
  baseMs: number | null
): { score: number; errPart: number; slowPart: number; ms: number | null } {
  const [n, e, t, k] = cell;
  const shrunkErr = (e + PRIOR_ATTEMPTS * baseErr) / (n + PRIOR_ATTEMPTS);
  const errPart = Math.max(0, (shrunkErr - baseErr) * 100);

  const ms = k > 0 ? t / k : null;
  let slowPart = 0;
  if (baseMs !== null && baseMs > 0) {
    const shrunkMs = (t + PRIOR_SAMPLES * baseMs) / (k + PRIOR_SAMPLES);
    slowPart = Math.min(SLOW_CAP, Math.max(0, shrunkMs / baseMs - 1)) * SLOW_POINTS;
  }
  return { score: errPart + slowPart, errPart, slowPart, ms };
}

function rank(
  kind: TargetKind,
  table: Record<string, Cell>,
  min: number,
  baseErr: number,
  baseMs: number | null,
  keep: number,
  accept: (id: string) => boolean
): Weakness[] {
  const out: Weakness[] = [];
  for (const [id, cell] of Object.entries(table)) {
    if (cell[0] < min || !accept(id)) continue;
    const s = score(cell, baseErr, baseMs);
    if (s.score < WEAK_SCORE) continue;
    const cause: Weakness["cause"] =
      s.errPart >= 1 && s.slowPart >= 1 ? "both" : s.errPart >= s.slowPart ? "accuracy" : "speed";
    out.push({
      kind,
      id,
      label: id,
      attempts: cell[0],
      errors: cell[1],
      errorPct: Math.round((cell[1] / cell[0]) * 100),
      avgMs: s.ms === null ? null : Math.round(s.ms),
      wpm: s.ms === null || s.ms <= 0 ? null : Math.round(12000 / s.ms),
      score: round1(s.score),
      cause,
    });
  }
  out.sort((a, b) => b.score - a.score || b.attempts - a.attempts || (a.id < b.id ? -1 : 1));
  return out.slice(0, keep);
}

/** Letters seen fewer than MIN_ATTEMPTS.keys times, most mistakes first, then least seen. */
export function undersampledLetters(stats: DrillStats): string[] {
  const out: { ch: string; n: number; e: number }[] = [];
  for (const ch of "abcdefghijklmnopqrstuvwxyz") {
    const cell = stats.keys[ch];
    const n = cell ? cell[0] : 0;
    if (n < MIN_ATTEMPTS.keys) out.push({ ch, n, e: cell ? cell[1] : 0 });
  }
  out.sort((a, b) => b.e - a.e || a.n - b.n || (a.ch < b.ch ? -1 : 1));
  return out.map((x) => x.ch);
}

/** Common pairs seen fewer than MIN_ATTEMPTS.pairs times: most mistakes first, then least seen, then most common. */
export function undersampledPairs(stats: DrillStats): string[] {
  const out: { pair: string; n: number; e: number; order: number }[] = [];
  COMMON_PAIRS.forEach((pair, order) => {
    const cell = stats.pairs[pair];
    const n = cell ? cell[0] : 0;
    if (n < MIN_ATTEMPTS.pairs) out.push({ pair, n, e: cell ? cell[1] : 0, order });
  });
  out.sort((a, b) => b.e - a.e || a.n - b.n || a.order - b.order);
  return out.map((x) => x.pair);
}

export function analyze(stats: DrillStats): Analysis {
  const keyCells = Object.values(stats.keys);
  const attempts = totalAttempts(stats);
  const keyErrors = sum(keyCells, 1);
  const baseErr = attempts > 0 ? keyErrors / attempts : 0;
  const lat = sum(keyCells, 2);
  const samples = sum(keyCells, 3);
  const baseMs = samples >= 20 ? lat / samples : null;

  // Words are judged per word (any slip in the word counts), so they have their own baseline.
  const wordCells = Object.values(stats.words);
  const wordAttempts = sum(wordCells, 0);
  const wordBase = wordAttempts >= 10 ? sum(wordCells, 1) / wordAttempts : Math.min(0.5, baseErr * 5);

  return {
    ready: attempts >= READY_ATTEMPTS,
    attempts,
    baseErrorPct: round1(baseErr * 100),
    baseMs: baseMs === null ? null : Math.round(baseMs),
    baseWpm: baseMs === null || baseMs <= 0 ? null : Math.round(12000 / baseMs),
    keys: rank("key", stats.keys, MIN_ATTEMPTS.keys, baseErr, baseMs, KEEP.keys, (id) => id !== " " && drillableKey(id)),
    pairs: rank("pair", stats.pairs, MIN_ATTEMPTS.pairs, baseErr, baseMs, KEEP.pairs, (id) => drillableKey(id[0]) && drillableKey(id[1])),
    words: rank("word", stats.words, MIN_ATTEMPTS.words, wordBase, baseMs, KEEP.words, () => true),
    probes: undersampledLetters(stats),
    pairProbes: undersampledPairs(stats),
  };
}

/** Whether there is anything to drill for this kind of target. */
export function hasTargets(analysis: Analysis, kind: "keys" | "pairs" | "words"): boolean {
  return analysis[kind].length > 0;
}
