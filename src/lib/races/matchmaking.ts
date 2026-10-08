import { searchBand } from "./rating";
import type { LobbyPlayer, RaceConfig } from "./types";

// Skill-based grouping for the shared lobby (Phase 2, item 6).
//
// There is no matchmaking server: every waiting browser sees the same
// Presence list (id, name, joinedAt, rating) and runs THIS function on it, so
// they all derive the same groups — and therefore agree on who leads each
// group (its longest-waiting member) — without exchanging a single message.
// The leader then broadcasts the actual group in `race:start`, which is the
// only thing the others obey, so a momentary disagreement (clock skew
// changing a band by one step) can at worst delay a start, never split a race.

function waited(p: LobbyPlayer, now: number): number {
  return Math.max(0, now - p.joinedAt);
}

/** How wide a rating gap this player currently tolerates. */
export function bandFor(p: LobbyPlayer, now: number, cfg: RaceConfig): number {
  return searchBand(waited(p, now), cfg);
}

/**
 * Two players can race each other when their rating gap fits inside BOTH of
 * their current bands. The newer arrival has the narrower band, so a fresh
 * player is never dropped into a race with someone far above or below them
 * just because the other side has been waiting a while.
 */
export function compatible(a: LobbyPlayer, b: LobbyPlayer, now: number, cfg: RaceConfig): boolean {
  const gap = Math.abs(a.rating - b.rating);
  return gap <= Math.min(bandFor(a, now, cfg), bandFor(b, now, cfg));
}

/**
 * Splits the lobby into race-sized groups. `waiting` must already be sorted
 * earliest-joiner-first (sortWaiting). The longest-waiting unplaced player
 * anchors each group and it takes, in join order, every later player who is
 * compatible with ALL current members — so a group's spread is bounded by the
 * band, not just each member's distance from the anchor.
 */
export function formGroups(waiting: LobbyPlayer[], now: number, cfg: RaceConfig): LobbyPlayer[][] {
  const pool = [...waiting];
  const groups: LobbyPlayer[][] = [];
  while (pool.length > 0) {
    const anchor = pool.shift() as LobbyPlayer;
    const group = [anchor];
    for (let i = 0; i < pool.length && group.length < cfg.maxPlayers; ) {
      const candidate = pool[i];
      if (group.every((member) => compatible(member, candidate, now, cfg))) {
        group.push(candidate);
        pool.splice(i, 1);
      } else {
        i++;
      }
    }
    groups.push(group);
  }
  return groups;
}

/** The group this player belongs to right now (always includes them). */
export function groupFor(waiting: LobbyPlayer[], meId: string, now: number, cfg: RaceConfig): LobbyPlayer[] {
  return formGroups(waiting, now, cfg).find((g) => g.some((p) => p.id === meId)) ?? [];
}
