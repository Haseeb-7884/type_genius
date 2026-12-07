import { analyze, hasTargets, type Analysis, type Weakness } from "./analyze";
import type { DrillStats } from "./stats";
import { DRILL_WORDS } from "./words";

/**
 * Builds a practice text from a student's weak spots. The text is made of real
 * words: for weak keys and letter pairs we pick the everyday words that contain
 * them most often, and weak words are repeated (a few times, mixed in with other
 * words so it is not a wall of the same word).
 */

export type DrillMode = "mix" | "keys" | "pairs" | "words";
export type Rng = () => number;

export interface Drill {
  text: string;
  /** What the drill really targets. Can differ from the requested mode when there was nothing to aim at. */
  mode: DrillMode;
  /** True when there were no weak spots yet: a warm-up covering every letter instead. */
  warmup: boolean;
  /** The weak spots the drill is built around, for display. */
  focus: string[];
  wordCount: number;
}

export interface DrillOptions {
  /** Number of words, 8–80. Default 36. */
  words?: number;
  rng?: Rng;
  /** Pass an analysis you already have to avoid doing it twice. */
  analysis?: Analysis;
}

const DEFAULT_WORDS = 36;
const MAX_CHARS = 420;
/** Times one ordinary word may appear in a drill / one weak word. */
const CAP_ORDINARY = 2;
const CAP_WEAK_WORD = 3;
/** How many of the best-matching words are kept as candidates. */
const POOL = 60;
/** Share of a mix / weak-keys drill spent on letters we know too little about. */
const PROBE_SHARE = 0.15;

const SHORT_WORDS = DRILL_WORDS.filter((w) => w.length <= 6);

function int(rng: Rng, n: number): number {
  return Math.min(n - 1, Math.floor(rng() * n));
}

function shuffled<T>(rng: Rng, items: readonly T[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(rng, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Candidate {
  word: string;
  weight: number;
  /** Words from the student's own weak list may repeat more. */
  weak?: boolean;
}

/** The worst weak spot gets proportionally more of the drill than a mild one (score 27 vs 9 → ~5× not 3×). */
function emphasis(score: number): number {
  return Math.pow(score, 1.5);
}

function topCandidates(list: Candidate[]): Candidate[] {
  return list.sort((a, b) => b.weight - a.weight || (a.word < b.word ? -1 : 1)).slice(0, POOL);
}

function sampleWeighted(rng: Rng, list: Candidate[], usable: (c: Candidate) => boolean): Candidate | null {
  let total = 0;
  for (const c of list) if (usable(c)) total += c.weight;
  if (total <= 0) return null;
  let r = rng() * total;
  let last: Candidate | null = null;
  for (const c of list) {
    if (!usable(c)) continue;
    last = c;
    r -= c.weight;
    if (r <= 0) return c;
  }
  return last;
}

// ── weak keys ──────────────────────────────────────────────────────────────

const isLetter = (ch: string) => ch >= "a" && ch <= "z";

function letterCandidates(targets: Weakness[]): Candidate[] {
  const letters = targets.filter((t) => isLetter(t.id));
  if (letters.length === 0) return [];
  const out: Candidate[] = [];
  for (const word of DRILL_WORDS) {
    let weight = 0;
    for (const t of letters) {
      let count = 0;
      for (const ch of word) if (ch === t.id) count++;
      weight += Math.min(count, 2) * emphasis(t.score);
    }
    if (weight > 0) out.push({ word, weight });
  }
  return topCandidates(out);
}

function pairCandidates(targets: Weakness[]): Candidate[] {
  if (targets.length === 0) return [];
  const out: Candidate[] = [];
  for (const word of DRILL_WORDS) {
    let weight = 0;
    for (const t of targets) if (word.includes(t.id)) weight += emphasis(t.score);
    if (weight > 0) out.push({ word, weight });
  }
  return topCandidates(out);
}

function wordCandidates(targets: Weakness[]): Candidate[] {
  return targets.map((t) => ({ word: t.id, weight: emphasis(t.score), weak: true }));
}

/** Words with the letters and common pairs we know too little about (the first in each list count most). */
function probeCandidates(letters: string[], pairs: string[]): Candidate[] {
  const ls = letters.slice(0, 6);
  const ps = pairs.slice(0, 6);
  if (ls.length === 0 && ps.length === 0) return [];
  const out: Candidate[] = [];
  for (const word of DRILL_WORDS) {
    let weight = 0;
    ls.forEach((ch, i) => {
      if (word.includes(ch)) weight += ls.length - i;
    });
    ps.forEach((pair, i) => {
      if (word.includes(pair)) weight += (ps.length - i) * 0.7;
    });
    if (weight > 0) out.push({ word, weight });
  }
  return topCandidates(out);
}

function filler(rng: Rng): string {
  return SHORT_WORDS[int(rng, SHORT_WORDS.length)];
}

/** A token that makes you press a digit or a symbol, built from an everyday word. */
function symbolToken(ch: string, rng: Rng): string {
  const num = (len: number) => {
    let s = "";
    for (let i = 0; i < len; i++) s += String(int(rng, 10));
    return s.replace(/^0(?=\d)/, "1");
  };
  if (ch >= "0" && ch <= "9") {
    const len = 1 + int(rng, 3);
    const digits = num(len).split("");
    digits[int(rng, digits.length)] = ch;
    return digits.join("");
  }
  const w = filler(rng);
  switch (ch) {
    case ".":
    case ",":
    case ";":
    case ":":
    case "!":
    case "?":
      return w + ch;
    case "'":
      return `${w}'s`;
    case '"':
      return `"${w}"`;
    case "(":
    case ")":
      return `(${w})`;
    case "[":
    case "]":
      return `[${w}]`;
    case "{":
    case "}":
      return `{${w}}`;
    case "<":
    case ">":
      return `<${w}>`;
    case "$":
      return `$${num(2)}`;
    case "%":
      return `${num(2)}%`;
    case "#":
      return `#${w}`;
    case "@":
      return `@${w}`;
    default:
      return `${w}${ch}${filler(rng)}`;
  }
}

// ── building ───────────────────────────────────────────────────────────────

type Category = "keys" | "pairs" | "words";

const SHARE: Record<Category, number> = { keys: 0.4, pairs: 0.3, words: 0.3 };

function planSlots(rng: Rng, categories: Category[], n: number): Category[] {
  if (categories.length === 1) return Array<Category>(n).fill(categories[0]);
  const total = categories.reduce((s, c) => s + SHARE[c], 0);
  const slots: Category[] = [];
  for (const c of categories) {
    const count = Math.max(1, Math.round((SHARE[c] / total) * n));
    for (let i = 0; i < count; i++) slots.push(c);
  }
  while (slots.length > n) slots.pop();
  while (slots.length < n) slots.push(categories[0]);
  return shuffled(rng, slots);
}

/**
 * Words for when there is nothing to aim at yet: they cover every letter that has not been typed
 * often enough to judge (the whole alphabet for a new student), the rarely-used ones several times.
 */
export function warmupDrill(rng: Rng = Math.random, count = DEFAULT_WORDS, rare?: string[]): Drill {
  const letters = rare && rare.length > 0 ? rare : "abcdefghijklmnopqrstuvwxyz".split("");
  const need = new Set(letters);
  const pool = shuffled(rng, DRILL_WORDS);
  const picked: string[] = [];
  // Greedy: first the words that bring the most letters we do not have yet.
  while (need.size > 0 && picked.length < Math.min(14, count)) {
    let best = "";
    let bestGain = 0;
    for (const w of pool.slice(0, 400)) {
      let gain = 0;
      for (const ch of new Set(w)) if (need.has(ch)) gain++;
      if (gain > bestGain) {
        bestGain = gain;
        best = w;
      }
    }
    if (bestGain === 0) break;
    picked.push(best);
    for (const ch of best) need.delete(ch);
  }
  // Fill up with words that contain the most not-yet-judged letters, then ordinary words.
  const rareSet = new Set(letters);
  const weight = (w: string) => {
    let n = 0;
    for (const ch of new Set(w)) if (rareSet.has(ch)) n++;
    return n;
  };
  const fill = pool.filter((w) => !picked.includes(w));
  fill.sort((a, b) => weight(b) - weight(a));
  for (const w of fill) {
    if (picked.length >= count) break;
    picked.push(w);
  }
  const words = shuffled(rng, picked);
  return { text: words.join(" "), mode: "mix", warmup: true, focus: [], wordCount: words.length };
}

export function buildDrill(stats: DrillStats, mode: DrillMode, options: DrillOptions = {}): Drill {
  const rng = options.rng ?? Math.random;
  const analysis = options.analysis ?? analyze(stats);
  const count = Math.max(8, Math.min(80, Math.round(options.words ?? DEFAULT_WORDS)));

  if (!analysis.ready) return warmupDrill(rng, count, analysis.probes);

  // Which kinds of weak spot we can aim at.
  const available: Category[] = (["keys", "pairs", "words"] as const).filter((c) => hasTargets(analysis, c));
  if (available.length === 0) return warmupDrill(rng, count, analysis.probes);
  const wanted: Category[] = mode === "mix" ? available : available.includes(mode) ? [mode] : available;
  const usedMode: DrillMode = mode === "mix" || !available.includes(mode) ? "mix" : mode;

  const symbolKeys = analysis.keys.filter((t) => !isLetter(t.id));
  const pools: Record<Category, Candidate[]> = {
    keys: letterCandidates(analysis.keys),
    pairs: pairCandidates(analysis.pairs),
    words: wordCandidates(analysis.words),
  };
  const probePool = probeCandidates(analysis.probes, analysis.pairProbes);
  // Only the all-round drills probe; "weak pairs" and "weak words" stay exactly what was asked for.
  const probing = (usedMode === "mix" || usedMode === "keys") && probePool.length > 0;
  const symbolScore = symbolKeys.reduce((s, t) => s + t.score, 0);
  const letterScore = analysis.keys.filter((t) => isLetter(t.id)).reduce((s, t) => s + t.score, 0);
  const symbolShare = symbolScore <= 0 ? 0 : letterScore <= 0 ? 1 : Math.min(0.6, Math.max(0.15, symbolScore / (symbolScore + letterScore)));

  const uses = new Map<string, number>();
  const out: string[] = [];
  const canUse = (c: Candidate) => {
    const used = uses.get(c.word) ?? 0;
    return used < (c.weak ? CAP_WEAK_WORD : CAP_ORDINARY) && out[out.length - 1] !== c.word;
  };
  const note = (word: string) => {
    uses.set(word, (uses.get(word) ?? 0) + 1);
    out.push(word);
  };

  for (const category of planSlots(rng, wanted, count)) {
    if (category === "keys" && symbolKeys.length > 0 && rng() < symbolShare) {
      const target = sampleWeighted(
        rng,
        symbolKeys.map((t) => ({ word: t.id, weight: emphasis(t.score) })),
        () => true
      );
      if (target) {
        out.push(symbolToken(target.word, rng));
        continue;
      }
    }
    // A few slots test letters we know too little about, so the picture keeps filling in.
    if (probing && rng() < PROBE_SHARE) {
      const probe = sampleWeighted(rng, probePool, canUse);
      if (probe) {
        note(probe.word);
        continue;
      }
    }
    let pick = sampleWeighted(rng, pools[category], canUse);
    // A weak-word list is short, so in "words" drills only ~60% of slots are the weak words themselves.
    if (category === "words" && pick && rng() > 0.6) pick = null;
    if (pick) note(pick.word);
    else {
      // Nothing left in this pool: borrow from the other pools, then plain words.
      const other = wanted.filter((c) => c !== category);
      let borrowed: Candidate | null = null;
      for (const c of shuffled(rng, other)) {
        borrowed = sampleWeighted(rng, pools[c], canUse);
        if (borrowed) break;
      }
      if (borrowed) note(borrowed.word);
      else out.push(filler(rng));
    }
  }

  // Keep the text a sensible length.
  let text = out.join(" ");
  while (text.length > MAX_CHARS && out.length > 8) {
    out.pop();
    text = out.join(" ");
  }

  const focus: string[] = [];
  const add = (list: Weakness[], limit: number) => {
    for (const t of list.slice(0, limit)) focus.push(t.label);
  };
  if (wanted.includes("keys")) add(analysis.keys, 4);
  if (wanted.includes("pairs")) add(analysis.pairs, 4);
  if (wanted.includes("words")) add(analysis.words, 3);

  return { text, mode: usedMode, warmup: false, focus, wordCount: out.length };
}
