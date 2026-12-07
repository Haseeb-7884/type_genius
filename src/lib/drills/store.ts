import { fetchRemoteDrillStats, pushRemoteDrillStats } from "./remote";
import { addStats, emptyStats, isEmptyStats, mergeStats, sanitizeStats, type DrillStats } from "./stats";

// Where a student's drill counters live. Same guest-first model as the rest of the app: every
// browser keeps a copy (localStorage), and when you are signed in the same counters are also kept
// on your account (migration 0011) so they follow you between devices. The device copy is what
// Smart Practice reads, so it works offline and signed out.
//
// Merging two copies keeps, for every key / pair / word, the copy that has seen it more often
// (mergeStats). Known limit: two devices that both practise offline can each lose a few sessions
// of the other when they meet, and "forget my data" on one device is undone by another device that
// still has its copy. Drill counters only shape your own practice, so that is acceptable.

const KEY = "tg_drill_stats_v1";

/** Shared, never mutated: what the server renders and what an empty store reads as. */
export const EMPTY_DRILL_STATS: DrillStats = emptyStats();

// ── reading (useSyncExternalStore friendly) ────────────────────────────────

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedValue: DrillStats = EMPTY_DRILL_STATS;

function notify(): void {
  for (const listener of listeners) listener();
}

/** The device copy. The same object is returned until the stored text changes. */
export function getDrillStatsSnapshot(): DrillStats {
  if (typeof window === "undefined") return EMPTY_DRILL_STATS;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage unavailable — reads as empty.
  }
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    cachedValue = raw ? sanitizeStats(JSON.parse(raw)) : EMPTY_DRILL_STATS;
  } catch {
    cachedValue = EMPTY_DRILL_STATS;
  }
  return cachedValue;
}

export function getServerDrillStatsSnapshot(): DrillStats {
  return EMPTY_DRILL_STATS;
}

export function subscribeDrillStats(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function saveLocal(stats: DrillStats): void {
  try {
    if (isEmptyStats(stats)) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(stats));
  } catch {
    // Storage unavailable — the counters just won't survive a reload.
  }
  notify();
}

// ── writing ────────────────────────────────────────────────────────────────

// Everything that reads-then-writes runs one at a time, so two quick tests (or a test and a
// sign-in sync) can never overwrite each other's counters.
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job);
  queue = run.catch(() => undefined);
  return run;
}

/** Adds one finished typing run's counters (StatsCollector.snapshot()) to the stored ones. */
export function commitSessionStats(session: DrillStats): Promise<DrillStats> {
  return enqueue(async () => {
    const local = getDrillStatsSnapshot();
    if (isEmptyStats(session)) return local;
    // Signed in and readable → fold in what the account already has first.
    const remote = await fetchRemoteDrillStats();
    const base = remote ? mergeStats(local, remote) : local;
    const next = addStats(base, session);
    saveLocal(next);
    if (remote) await pushRemoteDrillStats(next);
    return next;
  });
}

/** Device copy merged with the account copy (when signed in and readable). Saves the merge on this device. */
export function loadDrillStats(): Promise<DrillStats> {
  return enqueue(async () => {
    const local = getDrillStatsSnapshot();
    const remote = await fetchRemoteDrillStats();
    if (!remote || isEmptyStats(remote)) return local;
    const merged = mergeStats(local, remote);
    if (JSON.stringify(merged) !== JSON.stringify(local)) saveLocal(merged);
    return merged;
  });
}

/** The once-per-sign-in pass (runGuestSync): meet in the middle, then bring the account copy up to date. */
export function syncDrillStats(): Promise<void> {
  return enqueue(async () => {
    const remote = await fetchRemoteDrillStats();
    if (!remote) return;
    const local = getDrillStatsSnapshot();
    const merged = mergeStats(local, remote);
    if (JSON.stringify(merged) !== JSON.stringify(local)) saveLocal(merged);
    if (!isEmptyStats(merged) && JSON.stringify(merged) !== JSON.stringify(remote)) await pushRemoteDrillStats(merged);
  });
}

/** "Forget my data": empties this device's copy and, when signed in, the account copy. */
export function resetDrillStats(): Promise<void> {
  return enqueue(async () => {
    saveLocal(emptyStats());
    await pushRemoteDrillStats(emptyStats());
  });
}
