import { pushCustomTest, deleteCustomTestRemote } from "@/lib/supabase/sync";
import type { CustomTest } from "@/lib/types";

// Local custom-test cache, read by every component unchanged. When signed
// in, create/update/delete each push through to Supabase in the background;
// mergeRemoteCustomTests() (called once per sign-in by lib/supabase/sync.ts)
// brings down anything created on another device. Play stats live in a
// separate, local-only key since CustomTest mirrors the SQL schema exactly
// and shouldn't grow extra fields the table doesn't have.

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
  void pushCustomTest(test);
  return { ok: true, test };
}

export function updateCustomTest(id: string, patch: { title?: string; body?: string }): { ok: true } | { ok: false; error: string } {
  const title = patch.title?.trim();
  const body = patch.body?.trim();
  if (title !== undefined && !title) return { ok: false, error: "Title is required." };
  if (body !== undefined && body.length < MIN_BODY_LENGTH) {
    return { ok: false, error: `Body must be at least ${MIN_BODY_LENGTH} characters.` };
  }
  let updated: CustomTest | undefined;
  const next = getCustomTests().map((t) => {
    if (t.id !== id) return t;
    updated = { ...t, ...(title !== undefined ? { title } : {}), ...(body !== undefined ? { body } : {}), updatedAt: new Date().toISOString() };
    return updated;
  });
  write(TESTS_KEY, next);
  if (updated) void pushCustomTest(updated);
  return { ok: true };
}

export function deleteCustomTest(id: string): void {
  write(TESTS_KEY, getCustomTests().filter((t) => t.id !== id));
  const stats = read<Record<string, CustomTestStats>>(STATS_KEY, {});
  delete stats[id];
  write(STATS_KEY, stats);
  void deleteCustomTestRemote(id);
}

/** Merges custom tests pulled from Supabase into the local cache — used
 * only by the sign-in sync pass (lib/supabase/sync.ts). Local ids win (they
 * were just pushed by that same sync pass, so remote already matches). */
export function mergeRemoteCustomTests(remote: CustomTest[]): void {
  if (typeof window === "undefined" || remote.length === 0) return;
  const existingIds = new Set(getCustomTests().map((t) => t.id).filter(Boolean));
  const toAdd = remote.filter((t) => t.id && !existingIds.has(t.id));
  if (toAdd.length === 0) return;
  write(TESTS_KEY, [...toAdd, ...getCustomTests()]);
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
