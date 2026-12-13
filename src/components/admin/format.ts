// Shared formatting for the admin pages — same toLocaleString pattern
// already used by history-client.tsx / benchmark-client.tsx, just kept in
// one place since every admin/*.tsx page needs it.

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function formatNumber(n: number): string {
  return n.toLocaleString();
}

// One role tier exists today ('admin' — locked to the account seeded via
// supabase/seed_admin_user.sql, see 0003_admin_role.sql). Displayed as
// "Super Admin" since finer-grained roles (e.g. a moderator tier with
// narrower access) are expected to sit under it later — this is just the
// label, the role column itself still only stores "user" | "admin" until
// that's actually built.
export function formatRole(role: string): string {
  return role === "admin" ? "Super Admin" : "User";
}

/** 30 -> "30s", 60 -> "1 min", 600 -> "10 min", 90 -> "1m 30s". */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s === 0 ? `${m} min` : `${m}m ${s}s`;
}

/** "Dec 9" (adds the year only when it is not the current one). Used in narrow tables. */
export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}
