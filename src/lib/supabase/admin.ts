import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client — full database access, bypasses Row Level
 * Security entirely (and can call the Admin Auth API, e.g. listUsers()).
 *
 * SERVER-ONLY. Every other Supabase client in this codebase
 * (lib/supabase/client.ts, lib/supabase/server.ts) is scoped to the
 * signed-in user's own rows by RLS; this one isn't, so it must never reach
 * the browser bundle. It backs the admin dashboard's cross-user reads
 * (src/app/admin/**) and scripts/create-admin-user.mjs. Every call site
 * that uses it must itself be gated by requireAdmin() first — this client
 * has no opinion about who's allowed to call it.
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createAdminClient() must never run in the browser.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "createAdminClient() requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  return createSupabaseClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
