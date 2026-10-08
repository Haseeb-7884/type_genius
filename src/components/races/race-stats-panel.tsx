"use client";

import { ordinal } from "./race-track";
import { RatingBadge } from "./rating-badge";
import { summarizeRaces, type RaceHistoryEntry } from "@/lib/races/history";
import { isProvisional, PROVISIONAL_GAMES } from "@/lib/races/rating";
import type { StoredRating } from "@/lib/races/rating-store";

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div style={{ background: "var(--soft)", borderRadius: 12, padding: "12px 10px", textAlign: "center" }}>
      <div style={{ fontSize: 22, fontWeight: 900 }}>{value}</div>
      <div className="sub" style={{ fontSize: 10, fontWeight: 800 }}>
        {label.toUpperCase()}
      </div>
    </div>
  );
}

export function RaceStatsPanel({ history, rating }: { history: RaceHistoryEntry[]; rating?: StoredRating }) {
  const summary = summarizeRaces(history);
  // Speed stats only count finished races, so with none yet show a dash
  // rather than a misleading 0 next to a race that clearly had a speed.
  const hasFinished = history.some((r) => r.finished);
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Your race stats</h2>
        {rating && (
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <RatingBadge rating={rating.rating} games={rating.games} size="md" />
            <span className="sub" style={{ fontSize: 12 }}>
              {isProvisional(rating.games)
                ? `Provisional · ${rating.games}/${PROVISIONAL_GAMES} rated races`
                : `Peak ${rating.peak} · ${rating.games} rated races`}
            </span>
          </span>
        )}
      </div>
      {history.length === 0 ? (
        <p className="sub" style={{ margin: 0 }}>
          No races yet — your results will show up here after your first race.
        </p>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 10 }}>
            <Tile label="Races" value={summary.races} />
            <Tile label="Wins" value={summary.wins} />
            <Tile label="Best WPM" value={hasFinished ? summary.bestWpm : "—"} />
            <Tile label="Avg WPM" value={hasFinished ? summary.avgWpm : "—"} />
            <Tile label="Avg accuracy" value={hasFinished ? `${summary.avgAccuracy}%` : "—"} />
          </div>
          <div style={{ marginTop: 16, display: "grid", gap: 6 }}>
            <div className="sub" style={{ fontSize: 12, fontWeight: 800 }}>
              RECENT RACES
            </div>
            {history.slice(0, 5).map((r) => (
              <div
                key={r.raceId}
                style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, padding: "8px 0", borderTop: "1px solid var(--line)" }}
              >
                <span style={{ fontWeight: 800 }}>
                  {r.finished ? ordinal(r.placement) : "DNF"} <span className="sub">of {r.playerCount}</span>
                </span>
                <span className="sub">
                  {r.wpm} WPM · {r.accuracy}%
                </span>
                <span className="sub">{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
