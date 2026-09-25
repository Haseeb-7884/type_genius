"use client";

import { usePathname } from "next/navigation";

/**
 * A handful of feature components (the games hub + game shell, the
 * leaderboard and history empty states, the typing test's result card)
 * are mounted at two different URLs: a public (site) route for guests
 * arriving from search/marketing, and an embedded route under
 * app/dashboard/** so a signed-in (or guest) user who's already inside
 * the dashboard shell (components/dashboard/user-shell.tsx) stays there
 * when they follow an in-page link instead of bouncing back out to the
 * public page. This hook is how those shared components pick the right
 * prefix for their own internal links without needing two copies of
 * themselves — "" outside the dashboard (unchanged, existing behavior),
 * "/dashboard" when already inside it.
 */
export function useDashboardBase(): string {
  const pathname = usePathname();
  return pathname.startsWith("/dashboard") ? "/dashboard" : "";
}
