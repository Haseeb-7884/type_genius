"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "./client";
import { isSupabaseConfigured } from "./config";

export interface UseUserResult {
  user: User | null;
  /** True until the initial session check resolves. Every consumer should
   * treat "loading" as its own state — never assume signed-out just because
   * user is still null. */
  loading: boolean;
}

/**
 * Client-side auth state, shared by the header, settings page, and the
 * guest-data sync provider. Reads the current session once on mount, then
 * stays live via onAuthStateChange (sign-in, sign-out, token refresh, and
 * profile-name updates via auth.updateUser() all flow through this same
 * listener — see settings-client.tsx's account section).
 */
export function useUser(): UseUserResult {
  const [user, setUser] = useState<User | null>(null);
  // Starts true only when Supabase is actually configured — otherwise there's
  // nothing to wait on and every consumer should treat this as signed-out
  // immediately.
  const [loading, setLoading] = useState(isSupabaseConfigured());

  useEffect(() => {
    // Nothing to wait on when unconfigured — the lazy initializer above
    // already started `loading` at false in that case, so there's no state
    // to set here, just nothing further to subscribe to.
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data.user);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return { user, loading };
}
