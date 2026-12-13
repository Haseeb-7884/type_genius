import type { User } from "@supabase/supabase-js";
import { createClient } from "./server";
import { isSupabaseConfigured } from "./config";

/**
 * Same checks as requireAdmin() (require-admin.ts), for route handlers (API
 * endpoints): instead of redirecting a browser, report who the caller is, or
 * null for "not an admin".
 */
export async function getAdminUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return profile?.role === "admin" ? user : null;
}
