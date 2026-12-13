import type { Metadata } from "next";
import { listAdminGameSummaries } from "@/lib/admin/queries";
import { formatNumber } from "@/components/admin/format";
import { ErrorPanel } from "@/components/admin/error-panel";
import { GAMES_CATALOG } from "@/lib/games/catalog";
import { errorMessage } from "@/lib/admin/error-message";

export const metadata: Metadata = { title: "Game Stats" };

// Reuse the same catalog the arcade hub renders from, so game_key ->
// title never drifts out of sync between the two. Falls back to the raw
// key for anything game_stats has data for but the catalog doesn't (there
// shouldn't be any, but a missing label is a better failure than a
// crash).
const GAME_LABELS: Record<string, string> = Object.fromEntries(
  GAMES_CATALOG.map((g) => [g.key, g.title])
);

export default async function AdminGamesPage() {
  let summaries: Awaited<ReturnType<typeof listAdminGameSummaries>> = [];
  let loadError: string | null = null;

  try {
    summaries = await listAdminGameSummaries();
  } catch (err) {
    loadError = errorMessage(err, "Failed to load game stats.");
  }

  return (
    <div>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Game Stats</h1>
        <p className="admin-page-sub">Aggregated play counts and top scores per arcade game.</p>
      </div>

      {loadError ? (
        <ErrorPanel message={loadError} />
      ) : (
        <div className="admin-panel">
          {summaries.length === 0 ? (
            <div className="admin-empty">No game sessions recorded for signed-in users yet.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Game</th>
                    <th>Total plays</th>
                    <th>Players</th>
                    <th>Top score</th>
                    <th>Top player</th>
                  </tr>
                </thead>
                <tbody>
                  {summaries.map((g) => (
                    <tr key={g.gameKey}>
                      <td>{GAME_LABELS[g.gameKey] || g.gameKey}</td>
                      <td>{formatNumber(g.totalPlays)}</td>
                      <td>{formatNumber(g.totalPlayers)}</td>
                      <td>{formatNumber(g.topScore)}</td>
                      <td>{g.topPlayerName || "—"}</td>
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
