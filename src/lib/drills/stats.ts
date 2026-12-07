/**
 * What the Smart Practice engine knows about how a student types: for every
 * key, every pair of neighbouring letters and every whole word, how often it
 * was typed, how often it was mistyped, and how long it took.
 *
 * It is gathered while you type (StatsCollector, fed by the typing test) and
 * stored as small counters — never the text you typed. The same numbers are
 * kept on the account (supabase/migrations/0011_typing_stats.sql) so Smart
 * Practice follows you between devices.
 */

/** [attempts, mistakes, total latency in ms, number of latency samples]. For words the last
 * two are the word's time (first letter → last letter) and its number of letter gaps. */
export type Cell = [n: number, e: number, t: number, k: number];

export interface DrillStats {
  v: 1;
  /** One key (letters folded to lower case; space is " "). */
  keys: Record<string, Cell>;
  /** Two neighbouring characters, e.g. "th". */
  pairs: Record<string, Cell>;
  /** A whole word, lower case, e.g. "because". */
  words: Record<string, Cell>;
}

export function emptyStats(): DrillStats {
  return { v: 1, keys: {}, pairs: {}, words: {} };
}

// ── limits ─────────────────────────────────────────────────────────────────
/** Past this many attempts an entry is halved, so recent typing outweighs old typing. */
const DECAY_AT = { keys: 400, pairs: 80, words: 40 } as const;
/** Most entries kept per table (the rarest are dropped first). */
const MAX_ENTRIES = { keys: 150, pairs: 700, words: 500 } as const;
/** A latency counts only if it is between 1 ms and this: longer is a pause, not typing speed. */
export const MAX_LATENCY_MS = 2000;

type Table = keyof typeof MAX_ENTRIES;
const TABLES: Table[] = ["keys", "pairs", "words"];

function validKey(table: Table, key: string): boolean {
  if (table === "keys") return key.length === 1;
  if (table === "pairs") return key.length === 2 && key !== "  ";
  return /^[a-z0-9']{3,14}$/.test(key);
}

function cleanCell(raw: unknown): Cell | null {
  if (!Array.isArray(raw) || raw.length !== 4) return null;
  const nums = raw.map((x) => (typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.round(x)) : NaN));
  if (nums.some((x) => Number.isNaN(x))) return null;
  const [n, e, t, k] = nums;
  if (n === 0 || e > n || n > 1e6 || t > 1e9 || k > n * 20) return null;
  return [n, e, t, k];
}

/** Anything read from storage or the network goes through here: unknown shapes become empty. */
export function sanitizeStats(raw: unknown): DrillStats {
  const out = emptyStats();
  if (!raw || typeof raw !== "object") return out;
  const src = raw as Record<string, unknown>;
  for (const table of TABLES) {
    const part = src[table];
    if (!part || typeof part !== "object" || Array.isArray(part)) continue;
    for (const [key, value] of Object.entries(part as Record<string, unknown>)) {
      if (!validKey(table, key)) continue;
      const cell = cleanCell(value);
      if (cell) out[table][key] = cell;
    }
    out[table] = trimTable(table, out[table]);
  }
  return out;
}

function trimTable(table: Table, entries: Record<string, Cell>): Record<string, Cell> {
  const keys = Object.keys(entries);
  if (keys.length <= MAX_ENTRIES[table]) return entries;
  keys.sort((a, b) => entries[b][0] - entries[a][0] || entries[b][1] - entries[a][1]);
  const kept: Record<string, Cell> = {};
  for (const key of keys.slice(0, MAX_ENTRIES[table])) kept[key] = entries[key];
  return kept;
}

function decay(table: Table, cell: Cell): Cell {
  if (cell[0] <= DECAY_AT[table]) return cell;
  return [Math.round(cell[0] / 2), Math.round(cell[1] / 2), Math.round(cell[2] / 2), Math.round(cell[3] / 2)];
}

/** `base` plus one session's counters. Pure: returns new stats. */
export function addStats(base: DrillStats, session: DrillStats): DrillStats {
  const out = emptyStats();
  for (const table of TABLES) {
    const merged: Record<string, Cell> = { ...base[table] };
    for (const [key, add] of Object.entries(session[table])) {
      const cur = merged[key];
      merged[key] = decay(table, cur ? [cur[0] + add[0], cur[1] + add[1], cur[2] + add[2], cur[3] + add[3]] : add);
    }
    out[table] = trimTable(table, merged);
  }
  return out;
}

/** Combines two copies of the same student's stats (this device and the account): for every entry,
 * the copy that has seen it more often wins. Order-independent for entries with different counts. */
export function mergeStats(a: DrillStats, b: DrillStats): DrillStats {
  const out = emptyStats();
  for (const table of TABLES) {
    const merged: Record<string, Cell> = { ...a[table] };
    for (const [key, cell] of Object.entries(b[table])) {
      const cur = merged[key];
      if (!cur || cell[0] > cur[0]) merged[key] = cell;
    }
    out[table] = trimTable(table, merged);
  }
  return out;
}

export function totalAttempts(stats: DrillStats): number {
  let n = 0;
  for (const cell of Object.values(stats.keys)) n += cell[0];
  return n;
}

export function isEmptyStats(stats: DrillStats): boolean {
  return TABLES.every((t) => Object.keys(stats[t]).length === 0);
}

// ── collecting ─────────────────────────────────────────────────────────────

const foldChar = (c: string): string => c.toLowerCase();

function bump(table: Record<string, Cell>, key: string, wrong: boolean, latency: number | null): void {
  const cell = table[key] ?? (table[key] = [0, 0, 0, 0]);
  cell[0] += 1;
  if (wrong) cell[1] += 1;
  if (latency !== null) {
    cell[2] += latency;
    cell[3] += 1;
  }
}

/** The target word that contains index i: where it starts and ends (inclusive), split on spaces. */
function wordSpan(target: string, i: number): { start: number; end: number } {
  let start = i;
  while (start > 0 && target[start - 1] !== " ") start--;
  let end = i;
  while (end + 1 < target.length && target[end + 1] !== " ") end++;
  return { start, end };
}

/**
 * Watches the typing input and counts, per keystroke, which key / letter pair /
 * word was being typed, whether it was right, and how long it took.
 * Call record() with every accepted change of the input (same contract as
 * ProofRecorder.record). It never keeps the typed text.
 */
export class StatsCollector {
  private stats: DrillStats = emptyStats();
  private value = "";
  /** When the previous change happened, but only if that change was a single letter added. */
  private lastAddAt: number | null = null;
  // The word being typed right now.
  private wordStart = -1;
  private wordFirstAt = 0;
  private wordWrong = false;

  reset(): void {
    this.stats = emptyStats();
    this.value = "";
    this.lastAddAt = null;
    this.wordStart = -1;
    this.wordWrong = false;
  }

  /** Counters gathered so far (a copy). */
  snapshot(): DrillStats {
    return sanitizeStats(this.stats);
  }

  get attempts(): number {
    return totalAttempts(this.stats);
  }

  record(next: string, target: string, now: number): void {
    const prev = this.value;
    if (next === prev) return;
    this.value = next;

    if (next.length === prev.length + 1 && next.startsWith(prev)) {
      this.onAdd(next, target, now);
      this.lastAddAt = now;
      return;
    }
    // Deleting, pasting or editing in the middle: not a clean keystroke, and the next
    // letter's latency would include the fix, so don't time it.
    this.lastAddAt = null;
    if (next.length < prev.length && prev.startsWith(next) && this.wordStart >= 0 && next.length <= this.wordStart) {
      this.wordStart = -1; // backed out of the word: its timing no longer means anything
    }
  }

  private onAdd(next: string, target: string, now: number): void {
    const i = next.length - 1;
    const expected = target[i];
    if (expected === undefined) return;
    const typed = next[i];
    const wrong = typed !== expected;
    const gap = this.lastAddAt === null ? null : now - this.lastAddAt;
    const latency = gap !== null && gap > 0 && gap <= MAX_LATENCY_MS ? gap : null;

    bump(this.stats.keys, foldChar(expected), wrong, latency);

    // A letter pair counts when the finger was already in place: the previous letter was typed right.
    if (i > 0 && expected !== " " && target[i - 1] !== " " && next[i - 1] === target[i - 1]) {
      bump(this.stats.pairs, foldChar(target[i - 1]) + foldChar(expected), wrong, latency);
    }

    // Whole-word tracking: only for words typed from their first letter.
    if (expected === " ") return;
    const span = wordSpan(target, i);
    if (i === span.start) {
      this.wordStart = span.start;
      this.wordFirstAt = now;
      this.wordWrong = false;
    }
    if (this.wordStart !== span.start) return;
    if (wrong) this.wordWrong = true;
    if (i === span.end) {
      const word = target.slice(span.start, span.end + 1).toLowerCase().replace(/[^a-z0-9']/g, "");
      const letters = span.end - span.start;
      if (/^[a-z0-9']{3,14}$/.test(word) && /[a-z]/.test(word) && letters >= 2) {
        const took = now - this.wordFirstAt;
        const cell = this.stats.words[word] ?? (this.stats.words[word] = [0, 0, 0, 0]);
        cell[0] += 1;
        if (this.wordWrong) cell[1] += 1;
        if (took > 0 && took <= MAX_LATENCY_MS * letters) {
          cell[2] += took;
          cell[3] += letters;
        }
      }
      this.wordStart = -1;
    }
  }
}
