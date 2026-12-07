/**
 * Keystroke-timing proof (Phase 2, item 8 — anti-cheat).
 *
 * While you type, a ProofRecorder logs ONE small number per change to the
 * input: how long since the previous change, and what kind of change it was.
 * It never records which keys you pressed — only timing and "right letter /
 * wrong letter / backspace / anything odd". When the result is saved, the
 * database (supabase/migrations/0010_anticheat.sql → proof_metrics) replays the
 * log and checks that the claimed speed and accuracy are really what those
 * keystrokes add up to, and that the rhythm looks human: not pasted, not a
 * fixed-interval script, not faster than anyone can type.
 *
 * Format (v1) — each event is one 16-bit number, little-endian:
 *
 *      bits 15..2  gap in ms since the previous event (0..16383, longer pauses clamp)
 *      bits  1..0  kind: 0 correct letter added · 1 wrong letter added
 *                        2 one letter deleted    · 3 anything else (paste, replace, mid-text edit)
 *
 * The events are base64-encoded and prefixed "v1:". Deleting several letters
 * at once (Ctrl+Backspace) is stored as that many kind-2 events, the extras
 * with a 0 ms gap, so the database can replay the text exactly. The SQL side
 * decodes this same layout — change them together.
 *
 * Honest limit: this stops pasted text, forged API calls and robotic scripts.
 * A script that fakes a human-looking rhythm event by event can still get
 * through; only a server that sees the keystrokes live could stop that.
 */

export const PROOF_PREFIX = "v1:";
/** Longest log we keep (matches the database cap); past it a run simply has no proof. */
export const MAX_PROOF_EVENTS = 30000;
export const MAX_GAP_MS = 16383;

export const KIND_CORRECT = 0;
export const KIND_WRONG = 1;
export const KIND_DELETE = 2;
export const KIND_BULK = 3;
export type ProofKind = 0 | 1 | 2 | 3;

export interface ProofEvent {
  gapMs: number;
  kind: ProofKind;
}

export function packEvent(gapMs: number, kind: ProofKind): number {
  const gap = Math.min(MAX_GAP_MS, Math.max(0, Math.round(gapMs)));
  return (gap << 2) | kind;
}

export class ProofRecorder {
  private words: number[] = [];
  private value = "";
  private lastAt: number | null = null;
  private overflow = false;

  /** Starts a fresh log (a new test or a new race). */
  reset(): void {
    this.words = [];
    this.value = "";
    this.lastAt = null;
    this.overflow = false;
  }

  /** Number of events logged so far. */
  get size(): number {
    return this.words.length;
  }

  /**
   * Logs one accepted change of the typing input.
   * @param next    the input's new value
   * @param target  the text being typed (used to tell right letters from wrong ones)
   * @param now     timestamp of the change, in ms
   * @param origin  when the very first gap should be measured from (a race's go
   *                signal); omit it and the first event is simply gap 0
   */
  record(next: string, target: string, now: number, origin: number | null = null): void {
    const prev = this.value;
    if (next === prev) return;
    const base = this.lastAt ?? origin ?? now;
    const gap = now - base;
    this.value = next;
    this.lastAt = now;

    if (next.length === prev.length + 1 && next.startsWith(prev)) {
      const i = next.length - 1;
      this.push(gap, next[i] === target[i] ? KIND_CORRECT : KIND_WRONG);
    } else if (next.length < prev.length && prev.startsWith(next)) {
      const removed = prev.length - next.length;
      this.push(gap, KIND_DELETE);
      for (let k = 1; k < removed; k++) this.push(0, KIND_DELETE);
    } else {
      this.push(gap, KIND_BULK);
    }
  }

  private push(gapMs: number, kind: ProofKind): void {
    if (this.words.length >= MAX_PROOF_EVENTS) {
      this.overflow = true;
      return;
    }
    this.words.push(packEvent(gapMs, kind));
  }

  /** The log as a "v1:…" string, or null when there is nothing (or too much) to send. */
  encode(): string | null {
    if (this.overflow || this.words.length === 0) return null;
    return encodeProof(this.words);
  }
}

export function encodeProof(words: readonly number[]): string {
  const bytes = new Uint8Array(words.length * 2);
  for (let i = 0; i < words.length; i++) {
    bytes[2 * i] = words[i] & 255;
    bytes[2 * i + 1] = words[i] >> 8;
  }
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return PROOF_PREFIX + btoa(binary);
}

/** Reads a proof back into events, or null if it isn't a valid v1 proof. Used by tests and tooling; the live check is in SQL. */
export function decodeProof(proof: string): ProofEvent[] | null {
  if (!proof.startsWith(PROOF_PREFIX)) return null;
  let binary: string;
  try {
    binary = atob(proof.slice(PROOF_PREFIX.length));
  } catch {
    return null;
  }
  if (binary.length % 2 !== 0 || binary.length === 0) return null;
  const events: ProofEvent[] = [];
  for (let i = 0; i < binary.length; i += 2) {
    const word = binary.charCodeAt(i) | (binary.charCodeAt(i + 1) << 8);
    events.push({ gapMs: word >> 2, kind: (word & 3) as ProofKind });
  }
  return events;
}
