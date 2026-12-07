import { saveGuestResult } from "./guest-storage";
import { pushResult } from "@/lib/supabase/sync";
import { savePendingProof } from "@/lib/anticheat/proof-store";
import type { ResultVerdict } from "@/lib/anticheat/verdict";
import type { TestResult } from "@/lib/types";

/**
 * Saves a completed test result. Every result — signed in or not — is
 * always written to the local guest cache first (every reading component
 * already knows how to read it, and it works instantly, offline). The
 * keystroke proof (lib/anticheat/proof.ts) is kept beside it until the
 * account has seen the result, so a result that syncs later — after sign-in,
 * or once you're back online — can still be verified.
 *
 * When signed in, pushResult() additionally sends the result to the account
 * in the background so it's there next time this account is opened on another
 * device. That push is fire-and-forget on purpose: nothing in the UI blocks
 * on a network round-trip just to show the result screen. `verdict` resolves
 * (never rejects) with what the account decided, for the result screen.
 */
export async function persistResult(
  result: TestResult,
  proof: string | null = null
): Promise<{
  savedTo: "guest";
  verdict: Promise<ResultVerdict>;
}> {
  const saved = saveGuestResult(result);
  if (saved.id) savePendingProof(saved.id, proof);
  return { savedTo: "guest", verdict: pushResult(saved) };
}
