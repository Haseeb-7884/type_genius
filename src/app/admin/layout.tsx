import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AdminShell } from "@/components/admin/admin-shell";
import { safeAvatarUrl } from "@/lib/account/avatar";
import "./admin.css";

export const metadata: Metadata = {
  title: {
    default: "Overview",
    template: "%s — Admin — TypeGenius",
  },
  // The admin panel is real user data, not marketing content — never let
  // it get indexed even though it also sits outside robots.txt's normal
  // reach.
  robots: { index: false, follow: false },
};

// Everything under /admin depends on who is signed in, so none of it may be
// prerendered at build time (a build has no session and would bake in the
// redirect to the home page).
export const dynamic = "force-dynamic";

// requireAdmin() runs on every request to any /admin/** route (this
// layout wraps all of them) — sign-in and role checks both happen here,
// once, so individual pages under admin/ never have to re-check either.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { user, displayName } = await requireAdmin();

  return (
    <AdminShell
      adminName={displayName || user.email || "Admin"}
      adminEmail={user.email ?? ""}
      adminAvatarUrl={safeAvatarUrl(user.user_metadata?.avatar_url)}
    >
      {children}
    </AdminShell>
  );
}
