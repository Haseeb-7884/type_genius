// Typing metric calculations, ported from the legacy app's inline logic.
// Kept as pure functions so they're easy to unit test later.

export interface CharState {
  expected: string;
  typed: string | null;
  status: "pending" | "correct" | "incorrect";
}

export interface LiveMetrics {
  wpm: number;
  accuracy: number;
  netWpm: number;
  correctChars: number;
  incorrectChars: number;
  errorsByChar: Record<string, number>;
}

/** Pure helper: derive per-character status from the target text and what's been typed so far. */
export function buildCharStates(target: string, typed: string): CharState[] {
  const out: CharState[] = new Array(target.length);
  for (let i = 0; i < target.length; i++) {
    const expected = target[i];
    if (i >= typed.length) {
      out[i] = { expected, typed: null, status: "pending" };
    } else {
      out[i] = {
        expected,
        typed: typed[i],
        status: typed[i] === expected ? "correct" : "incorrect",
      };
    }
  }
  return out;
}

/**
 * Standard WPM formula: one "word" = 5 characters of correctly typed text,
 * measured against elapsed time in minutes.
 */
export function computeLiveMetrics(
  chars: CharState[],
  elapsedMs: number
): LiveMetrics {
  const elapsedMinutes = Math.max(elapsedMs / 60000, 1 / 60000);

  let correctChars = 0;
  let incorrectChars = 0;
  const errorsByChar: Record<string, number> = {};

  for (const c of chars) {
    if (c.status === "correct") correctChars++;
    else if (c.status === "incorrect") {
      incorrectChars++;
      errorsByChar[c.expected] = (errorsByChar[c.expected] || 0) + 1;
    }
  }

  const typedChars = correctChars + incorrectChars;
  const grossWpm = Math.round(typedChars / 5 / elapsedMinutes);
  const netWpm = Math.max(
    0,
    Math.round((correctChars / 5 - incorrectChars / 5) / elapsedMinutes)
  );
  const accuracy =
    typedChars === 0 ? 100 : Math.round((correctChars / typedChars) * 100);

  return {
    wpm: Number.isFinite(grossWpm) ? Math.max(0, grossWpm) : 0,
    accuracy,
    netWpm,
    correctChars,
    incorrectChars,
    errorsByChar,
  };
}
