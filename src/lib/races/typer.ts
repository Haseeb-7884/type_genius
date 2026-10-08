import type { RaceConfig, RaceProgress } from "./types";

// The race input rules, kept pure. Unlike the regular test (which lets you
// type straight through mistakes), a race only counts the correctly typed
// *prefix* as progress — you have to fix an error to move forward — and
// the input refuses to run more than `maxErrorsAhead` characters past it.

export interface TyperState {
  typed: string;
  /** Characters entered so far (backspaces don't subtract). */
  keystrokes: number;
  /** Of those, how many were wrong at the moment they were typed. */
  errors: number;
  finishedAt: number | null;
}

export const EMPTY_TYPER: TyperState = { typed: "", keystrokes: 0, errors: 0, finishedAt: null };

/** Index of the first wrong character, or -1 if `typed` matches `target` so far. */
export function firstMismatch(target: string, typed: string): number {
  const n = Math.min(target.length, typed.length);
  for (let i = 0; i < n; i++) if (typed[i] !== target[i]) return i;
  return -1;
}

export function correctPrefixLength(target: string, typed: string): number {
  const bad = firstMismatch(target, typed);
  return bad === -1 ? Math.min(typed.length, target.length) : bad;
}

export function applyInput(
  target: string,
  prev: TyperState,
  rawValue: string,
  now: number,
  cfg: Pick<RaceConfig, "maxErrorsAhead">
): TyperState {
  if (prev.finishedAt !== null) return prev;

  let value = rawValue.slice(0, target.length);
  const bad = firstMismatch(target, value);
  if (bad !== -1 && value.length > bad + cfg.maxErrorsAhead) value = value.slice(0, bad + cfg.maxErrorsAhead);

  let keystrokes = prev.keystrokes;
  let errors = prev.errors;
  for (let i = prev.typed.length; i < value.length; i++) {
    keystrokes++;
    if (value[i] !== target[i]) errors++;
  }

  return {
    typed: value,
    keystrokes,
    errors,
    finishedAt: value === target ? now : null,
  };
}

export function keystrokeAccuracy(state: Pick<TyperState, "keystrokes" | "errors">): number {
  return state.keystrokes === 0 ? 100 : Math.round(((state.keystrokes - state.errors) / state.keystrokes) * 100);
}

/** Live stats for the HUD and the progress broadcast. `startAt` is the go signal. */
export function typerProgress(
  id: string,
  target: string,
  state: TyperState,
  startAt: number,
  now: number
): RaceProgress {
  const pos = correctPrefixLength(target, state.typed);
  const finished = state.finishedAt !== null;
  const elapsedMs = Math.max(1, (finished ? (state.finishedAt as number) : now) - startAt);
  // Floor the clock for the live number so the first keystroke doesn't read as 300 WPM.
  const wpmClockMs = finished ? elapsedMs : Math.max(2000, elapsedMs);
  return {
    id,
    pos,
    wpm: Math.round(pos / 5 / (wpmClockMs / 60000)),
    accuracy: keystrokeAccuracy(state),
    finished,
    finishMs: finished ? elapsedMs : null,
  };
}
