import { GRANTS_MIGRATION, isPermissionDenied } from "@/lib/admin/error-message";

// Every admin/*.tsx page fetches with the service-role client. Each page
// wraps its fetch in try/catch and renders this instead of crashing if a
// query fails, so a schema mismatch or a missing database permission shows
// up as a readable message here rather than a 500.
export function ErrorPanel({ message }: { message: string }) {
  const noAccess = isPermissionDenied(message);
  return (
    <div className="admin-panel">
      <div className="admin-empty" style={{ color: "var(--bad-text)" }}>
        Couldn&apos;t load this data: {message}
        {noAccess && (
          <div style={{ marginTop: 12, color: "var(--admin-muted)", fontSize: 13, lineHeight: 1.5 }}>
            The admin connection has no permission on this table yet. Run <code>{GRANTS_MIGRATION}</code> once in the
            Supabase SQL editor, then reload this page.
          </div>
        )}
      </div>
    </div>
  );
}
