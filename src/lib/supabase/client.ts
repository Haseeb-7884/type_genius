import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase client for use inside Client Components ('use client').
 * Safe to call repeatedly — createBrowserClient reuses the underlying
 * connection, but we still create one instance per import site.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
