import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { emptyStats, sanitizeStats, type DrillStats } from "./stats";

// The account copy of a student's drill counters (supabase/migrations/0011_typing_stats.sql).
// Both calls swallow every failure: Smart Practice always works from this device's copy,
// the account copy is only there so it follows the student between devices.

/** The signed-in student's stored counters: empty stats when they have none yet, null when they
 * can't be read (signed out, offline, or migration 0011 not run yet). */
export async function fetchRemoteDrillStats(): Promise<DrillStats | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = createClient();
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return null;
    const { data, error } = await supabase.from("typing_stats").select("stats").maybeSingle();
    if (error) return null;
    return data ? sanitizeStats((data as { stats: unknown }).stats) : emptyStats();
  } catch {
    return null;
  }
}

/** Replaces the account copy. False when it didn't go through. */
export async function pushRemoteDrillStats(stats: DrillStats): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = createClient();
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return false;
    const { error } = await supabase.rpc("save_typing_stats", { p_stats: stats });
    return !error;
  } catch {
    return false;
  }
}
