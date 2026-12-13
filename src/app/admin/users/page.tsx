import type { Metadata } from "next";
import { listAdminUsers } from "@/lib/admin/queries";
import { formatDate, formatNumber, formatRole } from "@/components/admin/format";
import { ErrorPanel } from "@/components/admin/error-panel";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { setUserRole } from "./actions";
import { errorMessage } from "@/lib/admin/error-message";

export const metadata: Metadata = { title: "Users" };

type SearchParams = Promise<{ q?: string; role?: string; notice?: string; type?: string }>;

const NOTICES: Record<string, string> = {
  promoted: "Done. That account is now an admin.",
  demoted: "Done. Admin access removed from that account.",
  self: "You can't change your own role. Ask another admin to do it.",
  invalid: "That request wasn't valid.",
  failed: "Couldn't update the role. Check the database connection and try again.",
};

export default async function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 80);
  const roleFilter = params.role === "admin" || params.role === "user" ? params.role : "";
  const notice = params.notice && NOTICES[params.notice] ? { text: NOTICES[params.notice], type: params.type === "ok" ? "ok" : "error" } : null;

  const { user: me } = await requireAdmin();

  let all: Awaited<ReturnType<typeof listAdminUsers>> = [];
  let loadError: string | null = null;
  try {
    all = await listAdminUsers();
  } catch (err) {
    loadError = errorMessage(err, "Failed to load users.");
  }

  const needle = q.toLowerCase();
  const users = all.filter(
    (u) =>
      (!roleFilter || u.role === roleFilter) &&
      (!needle || (u.displayName ?? "").toLowerCase().includes(needle) || (u.email ?? "").toLowerCase().includes(needle))
  );
  const adminCount = all.filter((u) => u.role === "admin").length;

  return (
    <div>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Users</h1>
        <p className="admin-page-sub">
          {loadError
            ? "Registered accounts."
            : `${formatNumber(all.length)} registered account${all.length === 1 ? "" : "s"}, ${formatNumber(adminCount)} of them admin${adminCount === 1 ? "" : "s"}.`}
        </p>
      </div>

      {notice && (
        <div className={`admin-notice is-${notice.type}`} role="status">
          {notice.text}
        </div>
      )}

      {loadError ? (
        <ErrorPanel message={loadError} />
      ) : (
        <div className="admin-panel">
          <div className="admin-toolbar">
            <form className="admin-filter-form" method="get" action="/admin/users" role="search">
              <input
                className="admin-input"
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Name or email"
                aria-label="Search users"
              />
              <select className="admin-select" name="role" defaultValue={roleFilter} aria-label="Filter by role">
                <option value="">All roles</option>
                <option value="admin">Admins</option>
                <option value="user">Users</option>
              </select>
              <button type="submit" className="admin-btn admin-btn-primary">
                Search
              </button>
              {(q || roleFilter) && (
                <a className="admin-btn" href="/admin/users">
                  Clear
                </a>
              )}
            </form>
            <span className="admin-muted" style={{ fontSize: 12.5 }}>
              Showing {formatNumber(users.length)} of {formatNumber(all.length)}
            </span>
          </div>

          {users.length === 0 ? (
            <div className="admin-empty">{all.length === 0 ? "No one has signed up yet." : "No accounts match that search."}</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th className="num">XP</th>
                    <th className="num">Streak</th>
                    <th>Joined</th>
                    <th>Last sign-in</th>
                    <th>Access</th>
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
                      <td className="num">{formatNumber(u.xp)}</td>
                      <td className="num">{formatNumber(u.streakCount)}</td>
                      <td>{formatDate(u.createdAt)}</td>
                      <td>{formatDate(u.lastSignInAt)}</td>
                      <td>
                        {u.id === me.id ? (
                          <span className="admin-pill">You</span>
                        ) : (
                          <form action={setUserRole} className="admin-inline-form">
                            <input type="hidden" name="id" value={u.id} />
                            <input type="hidden" name="role" value={u.role === "admin" ? "user" : "admin"} />
                            <input type="hidden" name="q" value={q} />
                            <input type="hidden" name="filter" value={roleFilter} />
                            <ConfirmButton
                              className={`admin-btn admin-btn-sm${u.role === "admin" ? " admin-btn-danger" : ""}`}
                              message={
                                u.role === "admin"
                                  ? `Remove admin access from ${u.email ?? "this account"}?`
                                  : `Make ${u.email ?? "this account"} an admin? They will be able to see all user data.`
                              }
                            >
                              {u.role === "admin" ? "Remove admin" : "Make admin"}
                            </ConfirmButton>
                          </form>
                        )}
                      </td>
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
