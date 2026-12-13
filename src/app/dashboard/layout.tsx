import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { UserShell } from "@/components/dashboard/user-shell";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeAvatarUrl } from "@/lib/account/avatar";
import "./dashboard.css";

export const metadata: Metadata = {
  title: {
    default: "Overview",
    template: "%s — Dashboard — TypeGenius",
  },
  // Signed-in, per-user data — there's nothing here Google should show a
  // searcher, and every real entry point to this content already exists as
  // public, indexable content one level up in (site)/** (e.g. /test).
  robots: { index: false, follow: false },
};

// The dashboard belongs to registered members only: anyone without a session
// is sent to the sign-in page (src/proxy.ts does the same on every request,
// this is the backstop for the server render). The rest of the site still
// works fully signed out.
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/login");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  const name =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email ||
    "Account";

  return (
    <UserShell initial={{ name, email: user.email ?? "", avatarUrl: safeAvatarUrl(user.user_metadata?.avatar_url) }}>
      {children}
    </UserShell>
  );
}
