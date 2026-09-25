"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/lib/supabase/use-user";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

// Sign-in is no longer deferred (Phase 1, Step 1) — email/password is live;
// Google is built and visible but disabled until the domain lands (see
// components/auth/google-button.tsx) so this stays a small, honest control
// either way.
export function AccountMenu() {
  const router = useRouter();
  const { user, loading } = useUser();
  // A dedicated fetch rather than adding `role` to useUser() itself: the
  // other two callers of that hook (account-section.tsx,
  // auth-sync-provider.tsx) never need it, so this keeps the extra query
  // scoped to the one place that does.
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // No setState here for the signed-out case: isAdmin only ever gets
    // read in the "user is signed in" branch below, so a stale true left
    // over from before a sign-out is never actually rendered — nothing to
    // reset. (Setting it synchronously in the effect body is exactly what
    // react-hooks/set-state-in-effect flags; the only setState call here
    // is the one inside .then(), an external-system callback.)
    if (!user) return;
    let active = true;
    createClient()
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (active) setIsAdmin(data?.role === "admin");
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (!isSupabaseConfigured()) return null;
  // Reserve the same slot while resolving so nothing jumps once we know —
  // an invisible placeholder beats a layout shift.
  if (loading) return <span style={{ width: 84, display: "inline-block" }} aria-hidden />;

  if (!user) {
    return (
      <Link href="/login" className="btn btn-primary" style={{ fontSize: 13, padding: "8px 14px" }}>
        Sign In
      </Link>
    );
  }

  const name =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email ||
    "Account";

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      {isAdmin && (
        <Link href="/admin" className="btn" style={{ fontSize: 12, padding: "7px 10px" }}>
          Admin Panel
        </Link>
      )}
      <Link href="/settings" className="sub" style={{ fontSize: 13, fontWeight: 700, maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {name}
      </Link>
      <button className="btn" onClick={handleSignOut} style={{ fontSize: 12, padding: "7px 10px" }}>
        Sign Out
      </button>
    </div>
  );
}
