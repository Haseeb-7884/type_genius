import type { TestResult } from "@/lib/types";

// Local persistence for every visitor, signed in or not — this is the
// always-on local cache every read path (dashboard/history/leaderboard/
// benchmark) reads from. When signed in, lib/supabase/sync.ts pushes each
// new result to Supabase in the background (see lib/typing/save-result.ts)
// and merges any results pulled from other devices back in here, so this
// stays the single source every component already knows how to read.

const GUEST_RESULTS_KEY = "tg_guest_results_v1";
const MAX_GUEST_RESULTS = 100;

export function saveGuestResult(result: TestResult): TestResult {
  const saved: TestResult = {
    ...result,
    // A stable id lets the sync layer push this exact row to Supabase and
    // recognize it (instead of re-inserting a duplicate) on every later
    // sync pass — assigned here, once, rather than by whichever caller
    // happens to persist first.
    id: result.id ?? crypto.randomUUID(),
    createdAt: result.createdAt ?? new Date().toISOString(),
  };
  if (typeof window === "undefined") return saved;
  try {
    const existing = getGuestResults();
    const next = [saved, ...existing].slice(0, MAX_GUEST_RESULTS);
    localStorage.setItem(GUEST_RESULTS_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable — the result just won't persist for this guest.
  }
  return saved;
}

/** Merges results pulled from Supabase into the local cache — used only by
 * the sign-in sync pass (lib/supabase/sync.ts). Existing ids win (they're
 * already the merged/canonical copy); anything new is added, then the list
 * is re-sorted newest-first and capped the same way saveGuestResult caps it. */
export function mergeRemoteResults(remote: TestResult[]): void {
  if (typeof window === "undefined" || remote.length === 0) return;
  try {
    const existingIds = new Set(getGuestResults().map((r) => r.id).filter(Boolean));
    const toAdd = remote.filter((r) => r.id && !existingIds.has(r.id));
    if (toAdd.length === 0) return;
    const merged = [...toAdd, ...getGuestResults()]
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
      .slice(0, MAX_GUEST_RESULTS);
    localStorage.setItem(GUEST_RESULTS_KEY, JSON.stringify(merged));
  } catch {
    // Storage unavailable — the merge just won't persist.
  }
}

/** Remembers what the account decided about results it has stored, so the
 * history can tell ranked runs from unranked ones. Called by the sync layer. */
export function applyResultVerdicts(
  rows: { id: string; accepted: boolean; verified: boolean; reasons: string[] }[]
): void {
  if (typeof window === "undefined" || rows.length === 0) return;
  try {
    const byId = new Map(rows.filter((r) => r.accepted).map((r) => [r.id, r]));
    if (byId.size === 0) return;
    let changed = false;
    const next = getGuestResults().map((r) => {
      const verdict = r.id ? byId.get(r.id) : undefined;
      if (!verdict) return r;
      const sameFlags = (r.flags ?? []).join(",") === verdict.reasons.join(",");
      if (r.verified === verdict.verified && sameFlags) return r;
      changed = true;
      return { ...r, verified: verdict.verified, flags: verdict.reasons };
    });
    if (changed) localStorage.setItem(GUEST_RESULTS_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable — the verdict just isn't remembered on this device.
  }
}

export function getGuestResults(): TestResult[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GUEST_RESULTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
