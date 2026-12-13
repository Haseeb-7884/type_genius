// Supabase (PostgREST) errors are plain objects with a `message`, not Error
// instances, so `err instanceof Error ? err.message : "Failed to load X"` hid
// the real reason behind a generic sentence. This reads the message from both.

export function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === "object" && "message" in err) {
    const message = (err as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
}

/** True for Postgres "permission denied for table x" style errors. */
export function isPermissionDenied(message: string | null | undefined): boolean {
  return /permission denied/i.test(message ?? "");
}

export const GRANTS_MIGRATION = "supabase/migrations/0015_service_role_grants.sql";
