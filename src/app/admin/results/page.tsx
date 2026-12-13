import type { Metadata } from "next";
import Link from "next/link";
import { listAdminResults } from "@/lib/admin/queries";
import { formatDate, formatNumber } from "@/components/admin/format";
import { ErrorPanel } from "@/components/admin/error-panel";
import { reasonText } from "@/lib/anticheat/verdict";
import { errorMessage } from "@/lib/admin/error-message";

export const metadata: Metadata = { title: "Typing Results" };

type SearchParams = Promise<{ show?: string }>;

export default async function AdminResultsPage({ searchParams }: { searchParams: SearchParams }) {
  const { show } = await searchParams;
  const onlyFlagged = show === "flagged";

  let results: Awaited<ReturnType<typeof listAdminResults>> = [];
  let loadError: string | null = null;

  try {
    results = await listAdminResults(100, { onlyFlagged });
  } catch (err) {
    loadError = errorMessage(err, "Failed to load results.");
  }

  return (
    <div>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Typing Results</h1>
        <p className="admin-page-sub">
          Top results across every signed-in user, highest WPM first. &ldquo;Ranked&rdquo; means the keystroke proof
          checked out; anything else is saved to the player&apos;s history but kept off the leaderboard.
        </p>
      </div>

      <div className="admin-actions" style={{ marginBottom: 16 }}>
        <nav className="admin-tabs" aria-label="Result filter">
          <Link href="/admin/results" className="admin-tab" aria-current={onlyFlagged ? undefined : "page"}>
            Best results
          </Link>
          <Link href="/admin/results?show=flagged" className="admin-tab" aria-current={onlyFlagged ? "page" : undefined}>
            Failed keystroke check
          </Link>
        </nav>
      </div>

      {loadError ? (
        <ErrorPanel message={loadError} />
      ) : (
        <div className="admin-panel">
          {results.length === 0 ? (
            <div className="admin-empty">
              {onlyFlagged
                ? "No results have failed the keystroke check."
                : "No signed-in results yet — guest results stay on-device only."}
            </div>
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
                    <th>Ranked</th>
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
                      <td title={r.flags.map(reasonText).join("; ")}>
                        {r.verified === null ? (
                          "—"
                        ) : r.verified ? (
                          <span className="admin-badge">ranked</span>
                        ) : (
                          <span className="admin-badge admin-badge-muted">{r.flags[0] ?? "unranked"}</span>
                        )}
                      </td>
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
