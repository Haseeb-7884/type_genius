/**
 * What the server decided about a result (supabase/migrations/0010_anticheat.sql)
 * and how to say it to the player. Reason codes come straight from the database.
 */

export type ResultVerdict =
  /** Guest: saved on this device only. */
  | { status: "signed_out" }
  /** The account couldn't be reached (offline, or the anti-cheat migration isn't installed yet). */
  | { status: "unavailable" }
  /** Stored and counts for rankings. */
  | { status: "verified" }
  /** Stored in the player's own history but kept out of rankings. */
  | { status: "unverified"; reasons: string[] }
  /** Not stored (invalid values, rate limit, id belongs to someone else). */
  | { status: "rejected"; reasons: string[] };

/** One-line, player-facing explanation per reason code. */
export const REASON_TEXT: Record<string, string> = {
  no_proof: "it has no keystroke record (older results and some devices don't)",
  bad_proof: "its keystroke record couldn't be read",
  custom_text: "custom texts and Practice drills aren't ranked",
  too_short: "the run was too short to rank",
  pasted: "text was pasted or entered in bulk (autocorrect, swipe or voice typing can do this)",
  machine_timing: "the typing rhythm looked automated",
  inhuman_burst: "keystrokes arrived faster than a person can type",
  duration_mismatch: "the keystroke record doesn't match the length of the run",
  speed_mismatch: "the speed doesn't match the keystroke record",
  accuracy_mismatch: "the accuracy doesn't match the keystroke record",
  replayed_proof: "that keystroke record was already used for another result",
  rate_limited: "too many results were saved this hour",
  invalid: "the result had values that can't be right",
  id_taken: "that result belongs to another account",
};

export function reasonText(code: string): string {
  return REASON_TEXT[code] ?? "it didn't pass the integrity check";
}

/** The message under a result: null = say nothing. */
export function verdictMessage(verdict: ResultVerdict | null): { tone: "good" | "muted" | "warn"; text: string } | null {
  if (!verdict) return null;
  switch (verdict.status) {
    case "signed_out":
      return { tone: "muted", text: "Sign in and your verified tests can rank on the leaderboard." };
    case "unavailable":
      return null;
    case "verified":
      return { tone: "good", text: "✓ Verified — this run counts for the leaderboard." };
    case "unverified":
      return {
        tone: "warn",
        text: `Saved, but not ranked: ${verdict.reasons.length ? reasonText(verdict.reasons[0]) : "it didn't pass the integrity check"}.`,
      };
    case "rejected":
      return {
        tone: "warn",
        text: `Kept on this device only: ${verdict.reasons.length ? reasonText(verdict.reasons[0]) : "the account didn't accept it"}.`,
      };
  }
}
