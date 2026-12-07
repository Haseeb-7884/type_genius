"use client";

import { FlagIcon } from "@/components/dashboard/icons";
import { ordinal } from "./race-track";
import { RatingBadge } from "./rating-badge";
import { summarizeRaces, type RaceHistoryEntry } from "@/lib/races/history";
import { isProvisional, PROVISIONAL_GAMES } from "@/lib/races/rating";
import type { StoredRating } from "@/lib/races/rating-store";

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rc-tile">
      <div className="rc-tile-value">{value}</div>
      <div className="rc-tile-label">{label}</div>
    </div>
  );
}

export function RaceStatsPanel({ history, rating }: { history: RaceHistoryEntry[]; rating?: StoredRating }) {
  const summary = summarizeRaces(history);
  // Speed stats only count finished races, so with none yet show a dash
  // rather than a misleading 0 next to a race that clearly had a speed.
  const hasFinished = history.some((r) => r.finished);
  return (
    <section className="rc-card">
      <div className="rc-stats-head">
        <h2 className="rc-h2" style={{ fontSize: 20 }}>
          Your race stats
        </h2>
        {rating && (
          <span className="rc-actions" style={{ gap: 10 }}>
            <RatingBadge rating={rating.rating} games={rating.games} size="md" />
            <span className="rc-small">
              {isProvisional(rating.games)
                ? `Provisional · ${rating.games}/${PROVISIONAL_GAMES} rated races`
                : `Peak ${rating.peak} · ${rating.games} rated races`}
            </span>
          </span>
        )}
      </div>
      {history.length === 0 ? (
        <div className="rc-empty">
          <span className="rc-empty-icon" aria-hidden>
            <FlagIcon width={22} height={22} />
          </span>
          <p>No races yet — your results will show up here after your first race.</p>
        </div>
      ) : (
        <>
          <div className="rc-tiles">
            <Tile label="Races" value={summary.races} />
            <Tile label="Wins" value={summary.wins} />
            <Tile label="Best WPM" value={hasFinished ? summary.bestWpm : "—"} />
            <Tile label="Avg WPM" value={hasFinished ? summary.avgWpm : "—"} />
            <Tile label="Avg accuracy" value={hasFinished ? `${summary.avgAccuracy}%` : "—"} />
          </div>
          <div className="rc-recent">
            <div className="rc-label" style={{ marginBottom: 6 }}>
              Recent races
            </div>
            {history.slice(0, 5).map((r) => (
              <div key={r.raceId} className="rc-recent-row">
                <span>
                  <b>{r.finished ? ordinal(r.placement) : "DNF"}</b> <span className="rc-recent-meta">of {r.playerCount}</span>
                </span>
                <span className="rc-recent-meta">
                  {r.wpm} WPM · {r.accuracy}%
                </span>
                <span className="rc-recent-meta rc-recent-date">{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
