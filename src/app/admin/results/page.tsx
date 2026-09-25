import type { Metadata } from "next";
import { listAdminResults } from "@/lib/admin/queries";
import { formatDate, formatNumber } from "@/components/admin/format";
import { ErrorPanel } from "@/components/admin/error-panel";

export const metadata: Metadata = { title: "Typing Results" };

export default async function AdminResultsPage() {
  let results: Awaited<ReturnType<typeof listAdminResults>> = [];
  let loadError: string | null = null;

  try {
    results = await listAdminResults();
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Failed to load results.";
  }

  return (
    <div>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Typing Results</h1>
        <p className="admin-page-sub">Top results across every signed-in user, highest WPM first.</p>
      </div>

      {loadError ? (
        <ErrorPanel message={loadError} />
      ) : (
        <div className="admin-panel">
          {results.length === 0 ? (
            <div className="admin-empty">No signed-in results yet — guest results stay on-device only.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>WPM</th>
                    <th>Net WPM</th>
                    <th>Accuracy</th>
                    <th>Duration</th>
                    <th>Mode</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.id}>
                      <td>{r.displayName || "—"}</td>
                      <td>
                        <strong>{r.wpm}</strong>
                        {r.isBenchmark && (
                          <span className="admin-badge admin-badge-muted" style={{ marginLeft: 8 }}>
                            benchmark
                          </span>
                        )}
                      </td>
                      <td>{r.netWpm}</td>
                      <td>{r.accuracy}%</td>
                      <td>{formatNumber(r.durationSeconds)}s</td>
                      <td>{r.mode}</td>
                      <td>{formatDate(r.createdAt)}</td>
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
