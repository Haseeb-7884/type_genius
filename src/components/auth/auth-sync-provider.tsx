"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useUser } from "@/lib/supabase/use-user";
import { useTheme } from "@/components/layout/theme-provider";
import { runGuestSync } from "@/lib/supabase/sync";

/**
 * Mounted once in the root layout (inside ThemeProvider). Renders nothing —
 * its only job is noticing "a user just signed in" and kicking off
 * runGuestSync() exactly once for that sign-in (the ref guards against
 * re-running on every re-render, and resets on sign-out so a different
 * account signing in on the same device syncs correctly too).
 */
export function AuthSyncProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const { setTheme } = useTheme();
  const syncedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user) {
      syncedUserIdRef.current = null;
      return;
    }
    if (syncedUserIdRef.current === user.id) return;
    syncedUserIdRef.current = user.id;

    runGuestSync(user.id).then(() => {
      // runGuestSync writes a pulled theme straight to localStorage/DOM
      // (it has no access to this context) — reconcile the live React
      // state here so the toggle icon and Settings page match immediately.
      try {
        const pulled = localStorage.getItem("tg_theme");
        if (pulled === "light" || pulled === "dark") setTheme(pulled);
      } catch {
        // Storage unavailable.
      }
    });
  }, [user, setTheme]);

  return <>{children}</>;
}
