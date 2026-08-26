import type { CustomTest } from "@/lib/types";

// Guest-mode custom tests, mirroring the (dormant) `custom_tests` table's
// shape. Play stats live in a separate key since CustomTest mirrors the SQL
// schema exactly and shouldn't grow extra local-only fields.

const TESTS_KEY = "tg_guest_custom_tests_v1";
const STATS_KEY = "tg_guest_custom_test_stats_v1";
export const MIN_BODY_LENGTH = 20;

export interface CustomTestStats {
  playCount: number;
  bestWpm: number;
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable — change just won't persist.
  }
}

export function getCustomTests(): CustomTest[] {
  return read<CustomTest[]>(TESTS_KEY, []);
}

export function createCustomTest(input: { title: string; body: string }): { ok: true; test: CustomTest } | { ok: false; error: string } {
  const title = input.title.trim();
  const body = input.body.trim();
  if (!title) return { ok: false, error: "Title is required." };
  if (body.length < MIN_BODY_LENGTH) {
    return { ok: false, error: `Body must be at least ${MIN_BODY_LENGTH} characters.` };
  }
  const now = new Date().toISOString();
  const test: CustomTest = { id: crypto.randomUUID(), title, body, createdAt: now, updatedAt: now };
  write(TESTS_KEY, [test, ...getCustomTests()]);
  return { ok: true, test };
}

export function updateCustomTest(id: string, patch: { title?: string; body?: string }): { ok: true } | { ok: false; error: string } {
  const title = patch.title?.trim();
  const body = patch.body?.trim();
  if (title !== undefined && !title) return { ok: false, error: "Title is required." };
  if (body !== undefined && body.length < MIN_BODY_LENGTH) {
    return { ok: false, error: `Body must be at least ${MIN_BODY_LENGTH} characters.` };
  }
  const next = getCustomTests().map((t) =>
    t.id === id
      ? { ...t, ...(title !== undefined ? { title } : {}), ...(body !== undefined ? { body } : {}), updatedAt: new Date().toISOString() }
      : t
  );
  write(TESTS_KEY, next);
  return { ok: true };
}

export function deleteCustomTest(id: string): void {
  write(TESTS_KEY, getCustomTests().filter((t) => t.id !== id));
  const stats = read<Record<string, CustomTestStats>>(STATS_KEY, {});
  delete stats[id];
  write(STATS_KEY, stats);
}

export function getCustomTestStats(id: string): CustomTestStats {
  return read<Record<string, CustomTestStats>>(STATS_KEY, {})[id] ?? { playCount: 0, bestWpm: 0 };
}

export function recordCustomTestPlay(id: string, wpm: number): void {
  const stats = read<Record<string, CustomTestStats>>(STATS_KEY, {});
  const prev = stats[id] ?? { playCount: 0, bestWpm: 0 };
  stats[id] = { playCount: prev.playCount + 1, bestWpm: Math.max(prev.bestWpm, wpm) };
  write(STATS_KEY, stats);
}
