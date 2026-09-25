import type { Metadata } from "next";
import { listAdminUsers } from "@/lib/admin/queries";
import { formatDate, formatNumber, formatRole } from "@/components/admin/format";
import { ErrorPanel } from "@/components/admin/error-panel";

export const metadata: Metadata = { title: "Users" };

export default async function AdminUsersPage() {
  let users: Awaited<ReturnType<typeof listAdminUsers>> = [];
  let loadError: string | null = null;

  try {
    users = await listAdminUsers();
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Failed to load users.";
  }

  return (
    <div>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Users</h1>
        <p className="admin-page-sub">
          {loadError ? "Registered accounts." : `${formatNumber(users.length)} registered account${users.length === 1 ? "" : "s"}.`}
        </p>
      </div>

      {loadError ? (
        <ErrorPanel message={loadError} />
      ) : (
        <div className="admin-panel">
          {users.length === 0 ? (
            <div className="admin-empty">No one has signed up yet.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>XP</th>
                    <th>Streak</th>
                    <th>Joined</th>
                    <th>Last sign-in</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.displayName || "—"}</td>
                      <td>{u.email || "—"}</td>
                      <td>
                        <span className={`admin-badge${u.role === "admin" ? "" : " admin-badge-muted"}`}>
                          {formatRole(u.role)}
                        </span>
                      </td>
                      <td>{formatNumber(u.xp)}</td>
                      <td>{formatNumber(u.streakCount)}</td>
                      <td>{formatDate(u.createdAt)}</td>
                      <td>{formatDate(u.lastSignInAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
