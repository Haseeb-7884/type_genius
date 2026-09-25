import { saveGuestResult } from "./guest-storage";
import { pushResult } from "@/lib/supabase/sync";
import type { TestResult } from "@/lib/types";

/**
 * Saves a completed test result. Every result — signed in or not — is
 * always written to the local guest cache first (every reading component
 * already knows how to read it, and it works instantly, offline). When
 * signed in, pushResult() additionally fires a background insert into
 * Supabase so the same result is there next time this account is opened on
 * another device. That push is fire-and-forget on purpose: nothing in the
 * UI should block on network round-trip just to show the result screen.
 */
export async function persistResult(result: TestResult): Promise<{
  savedTo: "guest";
}> {
  const saved = saveGuestResult(result);
  void pushResult(saved);
  return { savedTo: "guest" };
}
