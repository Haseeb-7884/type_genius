// Live Multiplayer Typing Races (Phase 2, item 5 — docs/PROJECT_PLAN.md).
//
// Shared types + tunables for the whole races feature. The protocol is
// serverless on purpose: players coordinate over Supabase Realtime
// (Broadcast + Presence), so there is no game server to host. See
// client.ts for how the lobby, leader election and race flow work.

import type { RatedOpponent } from "./rating";

export interface RaceConfig {
  /** Presence/broadcast topic every waiting player joins. */
  lobbyTopic: string;
  /** Per-race topic is `${raceTopicPrefix}${raceId}`. */
  raceTopicPrefix: string;
  minPlayers: number;
  maxPlayers: number;
  /** After a 2nd player appears, wait this long for more to join before starting. */
  lobbyGraceMs: number;
  /** Countdown between "race found" and the go signal. */
  countdownMs: number;
  /** Minimum gap between progress broadcasts while typing (Realtime's default cap is 10/s). */
  progressIntervalMs: number;
  /** Once somebody finishes, everyone else has this long to finish too. */
  finishWindowMs: number;
  /** Absolute cap on race length after the go signal. */
  hardCapMs: number;
  /** A racer who never showed up on the race channel this long after "go" counts as left. */
  noShowMs: number;
  /** How many wrong characters a racer may type past their first mistake. */
  maxErrorsAhead: number;
  /** Reported speeds above this are clamped (cheap sanity bound; real anti-cheat is roadmap item 8). */
  maxWpm: number;
  // ── skill-based matchmaking (Phase 2, item 6) ──
  /** A fresh searcher is only matched with players within this many rating points… */
  bandBase: number;
  /** …and the band grows by this much every `bandStepMs` they keep waiting… */
  bandStep: number;
  bandStepMs: number;
  /** …until, after this long, any opponent is acceptable (so nobody waits forever). */
  bandOpenMs: number;
  /** How often a waiting player re-checks their group, so widening bands can form races. */
  lobbyTickMs: number;
}

export const DEFAULT_RACE_CONFIG: RaceConfig = {
  lobbyTopic: "tg-race-lobby-v1",
  raceTopicPrefix: "tg-race-v1-",
  minPlayers: 2,
  maxPlayers: 5,
  lobbyGraceMs: 3000,
  countdownMs: 8000,
  progressIntervalMs: 250,
  finishWindowMs: 30000,
  hardCapMs: 240000,
  noShowMs: 6000,
  maxErrorsAhead: 5,
  maxWpm: 300,
  bandBase: 150,
  bandStep: 75,
  bandStepMs: 4000,
  bandOpenMs: 30000,
  lobbyTickMs: 1000,
};

/** A player's skill rating (Elo-style, see rating.ts) and how many rated races it rests on. */
export interface PlayerRating {
  rating: number;
  games: number;
}

export interface RacePlayer extends PlayerRating {
  id: string;
  name: string;
}

/** What each waiting player publishes to the lobby via Presence. */
export interface LobbyPlayer extends RacePlayer {
  joinedAt: number;
}

/** Broadcast by the lobby leader to launch a race. */
export interface RaceStart {
  raceId: string;
  text: string;
  countdownMs: number;
  players: RacePlayer[];
}

/** One racer's live state, broadcast on the race channel. */
export interface RaceProgress {
  id: string;
  /** Length of the correctly typed prefix. */
  pos: number;
  wpm: number;
  accuracy: number;
  finished: boolean;
  /** Milliseconds from the go signal to finishing (own clock), null until finished. */
  finishMs: number | null;
}

export interface Standing {
  id: string;
  name: string;
  placement: number;
  pos: number;
  wpm: number;
  accuracy: number;
  finished: boolean;
  finishMs: number | null;
  left: boolean;
}

export type RacePhase = "idle" | "connecting" | "lobby" | "countdown" | "racing" | "finished";

export interface ActiveRace {
  id: string;
  text: string;
  players: RacePlayer[];
  /** Local epoch ms of the go signal. */
  startAt: number;
}

export interface RaceSnapshot {
  phase: RacePhase;
  me: RacePlayer | null;
  /** Everyone waiting in the lobby (includes me), earliest joiner first. */
  waiting: LobbyPlayer[];
  /** Ids of the players currently grouped with me (includes me) — the ones I'd race right now. */
  matched: string[];
  /** How far (rating points) an opponent may be from me right now; Infinity once the search is fully open. */
  band: number;
  race: ActiveRace | null;
  progress: Record<string, RaceProgress>;
  /** Racers who disconnected before finishing. */
  left: string[];
  standings: Standing[];
  error: string | null;
}

export interface RaceOutcome {
  raceId: string;
  placement: number;
  playerCount: number;
  finished: boolean;
  wpm: number;
  accuracy: number;
  netWpm: number;
  finishMs: number | null;
  standings: Standing[];
  /** True when I left mid-race — scored as a loss against everyone who typed. */
  forfeit: boolean;
  /** My rating going into the race (what the opponents were rated against). */
  rating: PlayerRating;
  /** The opponents who actually typed and how I did against each — the input to the rating update. */
  opponents: RatedOpponent[];
}
