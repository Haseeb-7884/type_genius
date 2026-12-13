import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "./server";
import { isSupabaseConfigured } from "./config";
import type { UserRole } from "@/lib/types";

export interface AdminContext {
  user: User;
  displayName: string | null;
  /** Always 'admin' today — profiles.role only has 'user'/'admin'
   * (0003_admin_role.sql). Returned anyway so the shell can label this as
   * "Super Admin" now and the label stays correct without a UI change
   * once a real admin/superadmin tier split lands. */
  role: UserRole;
}

/**
 * Guards every /admin route (called from admin/layout.tsx, so it runs
 * before any admin page renders). Two checks, in order:
 *
 *  1. Is anyone signed in at all? No -> /login, with `next` set so
 *     login-client.tsx can bounce straight back here after sign-in.
 *  2. Does their profile say role = 'admin'? This read goes through the
 *     ordinary cookie-scoped server client (lib/supabase/server.ts), not
 *     the service-role admin client — RLS already allows a user to read
 *     their own profile row (0001_init.sql), which is exactly the
 *     permission this check needs and no more. No -> back to the public
 *     site; an admin URL isn't something a regular account should even
 *     get a 403 flash from, so this fails quiet rather than loud.
 *
 * Pages under src/app/admin/** can assume both checks already passed and
 * go straight to fetching data with the service-role client.
 */
export async function requireAdmin(): Promise<AdminContext> {
  // Without Supabase credentials there are no accounts at all (guest-only
  // mode, see config.ts): send the visitor away instead of crashing with a 500.
  if (!isSupabaseConfigured()) {
    redirect("/");
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/");
  }

  return { user, displayName: profile.display_name ?? null, role: profile.role };
}
