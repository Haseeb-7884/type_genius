import type { TestResult } from "@/lib/types";

// Local persistence for signed-out visitors, replacing the legacy app's
// single global `typegenius_state_v3` localStorage blob with a
// narrowly-scoped key just for guest results. Once a guest signs in,
// Phase 2 will offer to import these into Supabase.

const GUEST_RESULTS_KEY = "tg_guest_results_v1";
const MAX_GUEST_RESULTS = 100;

export function saveGuestResult(result: TestResult): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getGuestResults();
    const next = [{ ...result, createdAt: new Date().toISOString() }, ...existing].slice(
      0,
      MAX_GUEST_RESULTS
    );
    localStorage.setItem(GUEST_RESULTS_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable — the result just won't persist for this guest.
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
