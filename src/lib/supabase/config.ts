// Whether real Supabase credentials have been configured. Both env vars are
// NEXT_PUBLIC_ so this check works identically on the server and in the
// browser bundle. Used to fail gracefully (guest-only mode) instead of
// crashing every page when someone runs the app before setting up Supabase.
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
