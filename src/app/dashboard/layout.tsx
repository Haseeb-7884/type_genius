import type { Metadata } from "next";
import type { ReactNode } from "react";
import { UserShell } from "@/components/dashboard/user-shell";
import "./dashboard.css";

export const metadata: Metadata = {
  title: {
    default: "Overview",
    template: "%s — Dashboard — TypeGenius",
  },
  // Signed-in, per-user data — same reasoning as admin/layout.tsx: there's
  // nothing here Google should show a searcher (it's either empty for a
  // fresh guest or one specific person's private results), and every real
  // entry point to this content already exists as public, indexable
  // content one level up in (site)/** (e.g. /test, /practice, /games).
  robots: { index: false, follow: false },
};

// No auth gate here on purpose — unlike admin/layout.tsx's requireAdmin(),
// guest mode is the permanent default across TypeGenius (see AGENTS.md /
// README), so /dashboard must render fully signed out too. UserShell itself
// is a client component that renders a "Sign In" call to action when
// there's no session, instead of this layout redirecting one away.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <UserShell>{children}</UserShell>;
}
