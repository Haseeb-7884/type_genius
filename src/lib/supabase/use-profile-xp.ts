"use client";

import { useEffect, useState } from "react";
import { createClient } from "./client";
import { isSupabaseConfigured } from "./config";
import { useUser } from "./use-user";

export interface ProfileXpState {
  xp: number;
  streakCount: number;
}

export interface UseProfileXpResult {
  /** null while signed out, still loading, or unconfigured — callers fall
   * back to deriving guest-only numbers from local results/game stats
   * (see lib/xp + dashboard-client.tsx), since a guest has no profiles row. */
  profile: ProfileXpState | null;
  loading: boolean;
}

/**
 * Authoritative account-wide XP + streak for the signed-in user, read
 * straight from `profiles` — the same row every RPC in
 * lib/supabase/sync.ts (increment_profile_xp, record_practice_activity)
 * writes to. This is what the dashboard's level display prefers over the
 * locally-derived guest total once someone is signed in, since it reflects
 * every device's history, not just this one's local storage.
 */
export function useProfileXp(): UseProfileXpResult {
  const { user, loading: userLoading } = useUser();
  const [profile, setProfile] = useState<ProfileXpState | null>(null);

  useEffect(() => {
    // Signed-out (or not-yet-resolved, or unconfigured): nothing to fetch.
    // No setState call in this branch — every setState below lives inside
    // the .then() callback instead, same pattern as use-user.ts, so the
    // signed-out/loading cases are derived on return rather than reset here.
    if (userLoading || !user || !isSupabaseConfigured()) return;

    let active = true;
    const supabase = createClient();
    supabase
      .from("profiles")
      .select("xp, streak_count")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (!active) return;
        setProfile(
          data
            ? {
                xp: (data.xp as number | undefined) ?? 0,
                streakCount: (data.streak_count as number | undefined) ?? 0,
              }
            : null
        );
      });

    return () => {
      active = false;
    };
  }, [user, userLoading]);

  return {
    profile: user ? profile : null,
    // Still resolving sign-in state, or signed in but this account's
    // profile row hasn't come back from Supabase yet.
    loading: userLoading || (Boolean(user) && !profile),
  };
}
