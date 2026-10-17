import { NICKNAME_MAX, NICKNAME_MIN } from "./types";

/**
 * Nickname rules, checked in the browser for instant feedback. The database
 * (set_leaderboard_profile in 0009_leaderboards.sql) enforces the same rules
 * and is the authority — this only saves a round trip, so keep them in step.
 */

// Control characters, markup brackets, and invisible / direction-changing
// characters (used to impersonate people or to scramble a table).
const FORBIDDEN = /[\u0001-\u001f\u007f-\u009f<>​-‏‪-‮⁠-⁤﻿]/;
// Staff-sounding names are reserved so nobody can pass for the team.
const RESERVED = /(admin|moderator|typegenius)/;

/** Collapses runs of whitespace and trims: "  Ada   Lovelace " → "Ada Lovelace". */
export function normalizeNickname(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

export type NicknameProblem = "length" | "characters" | "reserved";

/** What's wrong with a nickname, or null when it's fine. `isAdmin` skips the reserved-name rule. */
export function checkNickname(raw: string, isAdmin = false): NicknameProblem | null {
  const name = normalizeNickname(raw);
  const length = [...name].length; // code points, like the database's char_length
  if (length < NICKNAME_MIN || length > NICKNAME_MAX) return "length";
  if (FORBIDDEN.test(name) || !/[^\s\p{P}\p{S}]/u.test(name)) return "characters";
  const flat = name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  if (!isAdmin && RESERVED.test(flat)) return "reserved";
  return null;
}

export function nicknameProblemMessage(problem: NicknameProblem): string {
  switch (problem) {
    case "length":
      return `Use ${NICKNAME_MIN}–${NICKNAME_MAX} characters.`;
    case "characters":
      return "Use at least one letter or number, and no symbols like < or >.";
    case "reserved":
      return "That nickname is reserved. Please pick another one.";
  }
}
