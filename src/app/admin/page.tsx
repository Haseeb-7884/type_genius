import Link from "next/link";
import { getOverviewStats } from "@/lib/admin/queries";
import { formatDate, formatNumber, formatRole } from "@/components/admin/format";
import { ErrorPanel } from "@/components/admin/error-panel";
import { UsersIcon, ActivityIcon, AwardIcon, FileTextIcon, GamepadIcon, type IconProps } from "@/components/admin/icons";
import type { ComponentType } from "react";

export default async function AdminOverviewPage() {
  let stats: Awaited<ReturnType<typeof getOverviewStats>> | null = null;
  let loadError: string | null = null;

  try {
    stats = await getOverviewStats();
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Failed to load dashboard data.";
  }

  return (
    <div>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Overview</h1>
        <p className="admin-page-sub">Everything TypeGenius has tracked so far, at a glance.</p>
      </div>

      {loadError ? (
        <ErrorPanel message={loadError} />
      ) : (
        stats && (
          <>
            <div className="admin-stat-grid">
              <StatCard icon={UsersIcon} label="Registered users" value={formatNumber(stats.totalUsers)} />
              <StatCard icon={ActivityIcon} label="Typing results logged" value={formatNumber(stats.totalResults)} />
              <StatCard icon={AwardIcon} label="Certificates issued" value={formatNumber(stats.totalCertificates)} />
              <StatCard icon={FileTextIcon} label="Custom tests created" value={formatNumber(stats.totalCustomTests)} />
              <StatCard icon={GamepadIcon} label="Arcade game sessions" value={formatNumber(stats.totalGameSessions)} />
            </div>

            <div className="admin-panel">
              <div className="admin-panel-header">
                <span className="admin-panel-title">Recently joined</span>
                <Link href="/admin/users" className="sub" style={{ fontSize: 12.5, fontWeight: 700 }}>
                  View all users →
                </Link>
              </div>
              {stats.recentUsers.length === 0 ? (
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
                        <th>Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentUsers.map((u) => (
                        <tr key={u.id}>
                          <td>{u.displayName || "—"}</td>
                          <td>{u.email || "—"}</td>
                          <td>
                            <span className={`admin-badge${u.role === "admin" ? "" : " admin-badge-muted"}`}>
                              {formatRole(u.role)}
                            </span>
                          </td>
                          <td>{formatNumber(u.xp)}</td>
                          <td>{formatDate(u.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<IconProps>;
  label: string;
  value: string;
}) {
  return (
    <div className="admin-stat-card">
      <div>
        <div className="admin-stat-label">{label}</div>
        <div className="admin-stat-value">{value}</div>
      </div>
      <div className="admin-stat-icon" aria-hidden>
        <Icon />
      </div>
    </div>
  );
}
