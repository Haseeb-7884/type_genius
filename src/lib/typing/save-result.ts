import { saveGuestResult } from "./guest-storage";
import type { TestResult } from "@/lib/types";

/**
 * Saves a completed test result. Sign-in (Supabase Auth + Google) is
 * deferred to a later phase, so for now every result — signed-in or not —
 * is saved as a local guest result. Once auth lands, this will branch to
 * an authenticated Supabase insert the same way the legacy app branched
 * between Firestore and localStorage.
 */
export async function persistResult(result: TestResult): Promise<{
  savedTo: "guest";
}> {
  saveGuestResult(result);
  return { savedTo: "guest" };
}
