import { sanitizeRating } from "./rating";
import type {
  LobbyPlayer,
  RaceConfig,
  RacePlayer,
  RaceProgress,
  RaceStart,
  Standing,
} from "./types";

// Pure helpers — no timers, no network, no React — so every rule that
// decides who leads a lobby, how input is judged and how standings are
// ranked can be tested in isolation.

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g;

/** Names arrive from other browsers, so they're cleaned and length-capped
 * (React escapes them on render; this just keeps lanes tidy). */
export function sanitizeName(raw: unknown, fallback: string): string {
  const text = typeof raw === "string" ? raw.replace(CONTROL_CHARS, " ").replace(/\s+/g, " ").trim() : "";
  return (text || fallback).slice(0, 16);
}

/** Dedupes by id and orders earliest joiner first (ties broken by id) —
 * every client sorts the same Presence data the same way, which is what
 * lets them agree on a leader without talking to each other. */
export function sortWaiting(list: LobbyPlayer[]): LobbyPlayer[] {
  const byId = new Map<string, LobbyPlayer>();
  for (const p of list) if (!byId.has(p.id)) byId.set(p.id, p);
  return [...byId.values()].sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Validates one Presence entry from the lobby (it came from another browser). */
export function parseLobbyPlayer(raw: unknown): LobbyPlayer | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  if (typeof d.id !== "string" || d.id.length === 0 || d.id.length > 64) return null;
  if (typeof d.joinedAt !== "number" || !Number.isFinite(d.joinedAt)) return null;
  const { rating, games } = sanitizeRating(d);
  return { id: d.id, name: sanitizeName(d.name, "Racer"), joinedAt: d.joinedAt, rating, games };
}

/** Group members as they travel in `race:start` (rating included, so every client rates against the same numbers). */
export function toRacePlayer(p: RacePlayer): RacePlayer {
  return { id: p.id, name: p.name, rating: p.rating, games: p.games };
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Validates + clamps a progress message from another browser. Returns
 * null for anything malformed or from a player who isn't in this race. */
export function parseProgress(
  raw: unknown,
  players: RacePlayer[],
  totalChars: number,
  cfg: RaceConfig
): RaceProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string" || !players.some((p) => p.id === r.id)) return null;
  const pos = finiteNumber(r.pos);
  const wpm = finiteNumber(r.wpm);
  const accuracy = finiteNumber(r.accuracy);
  if (pos === null || wpm === null || accuracy === null) return null;

  const finished = r.finished === true && Math.round(pos) >= totalChars;
  // Fastest possible finish at the speed cap — anything quicker is clamped.
  const minFinishMs = Math.ceil((totalChars / 5 / cfg.maxWpm) * 60000);
  const rawFinish = finiteNumber(r.finishMs);
  return {
    id: r.id,
    pos: Math.min(totalChars, Math.max(0, Math.round(pos))),
    wpm: Math.min(cfg.maxWpm, Math.max(0, Math.round(wpm))),
    accuracy: Math.min(100, Math.max(0, Math.round(accuracy))),
    finished,
    finishMs: finished ? Math.max(minFinishMs, Math.round(rawFinish ?? minFinishMs)) : null,
  };
}

/** Finishers by time, then everyone else by distance covered. */
export function computeStandings(
  players: RacePlayer[],
  progress: Record<string, RaceProgress>,
  left: string[]
): Standing[] {
  const rows = players.map((p) => {
    const pr = progress[p.id];
    return {
      id: p.id,
      name: p.name,
      pos: pr?.pos ?? 0,
      wpm: pr?.wpm ?? 0,
      accuracy: pr?.accuracy ?? 100,
      finished: pr?.finished ?? false,
      finishMs: pr?.finishMs ?? null,
      left: left.includes(p.id) && !pr?.finished,
    };
  });
  rows.sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.finished && b.finished) return (a.finishMs ?? 0) - (b.finishMs ?? 0) || (a.id < b.id ? -1 : 1);
    return b.pos - a.pos || b.wpm - a.wpm || (a.id < b.id ? -1 : 1);
  });
  return rows.map((row, i) => ({ ...row, placement: i + 1 }));
}

/** True once nobody is still racing: everyone finished or disconnected. */
export function everyoneDone(players: RacePlayer[], progress: Record<string, RaceProgress>, left: string[]): boolean {
  return players.every((p) => progress[p.id]?.finished || left.includes(p.id));
}

/** Validates a `race:start` broadcast. Returns null unless it's well-formed
 * and actually includes this player. */
export function parseStart(raw: unknown, meId: string, cfg: RaceConfig): RaceStart | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.raceId !== "string" || r.raceId.length === 0 || r.raceId.length > 64) return null;
  if (typeof r.text !== "string" || r.text.length === 0 || r.text.length > 2000) return null;
  if (!Array.isArray(r.players) || r.players.length < 1 || r.players.length > cfg.maxPlayers) return null;
  const players: RacePlayer[] = [];
  for (const p of r.players) {
    if (!p || typeof p !== "object" || typeof (p as RacePlayer).id !== "string") return null;
    const { rating, games } = sanitizeRating(p);
    players.push({ id: (p as RacePlayer).id, name: sanitizeName((p as RacePlayer).name, "Racer"), rating, games });
  }
  if (!players.some((p) => p.id === meId)) return null;
  const countdown = finiteNumber(r.countdownMs);
  return {
    raceId: r.raceId,
    text: r.text,
    countdownMs: Math.min(30000, Math.max(1000, countdown ?? cfg.countdownMs)),
    players,
  };
}

/** A race only counts (history, XP) if somebody else actually typed —
 * otherwise a lobby of no-shows would hand out free wins. */
export function raceWasCounted(standings: Standing[], meId: string): boolean {
  return standings.some((s) => s.id !== meId && s.pos > 0);
}
