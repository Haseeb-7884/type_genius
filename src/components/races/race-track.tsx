"use client";

import type { RacePlayer, RaceProgress } from "@/lib/races/types";
import { RatingBadge } from "./rating-badge";

// One lane colour per player slot (the lobby caps a race at 5), in the
// site's blue→purple brand range plus three accents that stay readable on
// both themes.
export const LANE_COLORS = ["var(--brand)", "#7c3aed", "#16a34a", "#f59e0b", "#ec4899"];

export function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface RaceTrackProps {
  players: RacePlayer[];
  progress: Record<string, RaceProgress>;
  left: string[];
  meId: string;
  totalChars: number;
}

/** One progress lane per racer. Widths animate between the ~4/s updates so movement looks continuous. */
export function RaceTrack({ players, progress, left, meId, totalChars }: RaceTrackProps) {
  return (
    <div style={{ display: "grid", gap: 14 }} role="list" aria-label="Race progress">
      {players.map((player, i) => {
        const p = progress[player.id];
        const pct = p ? Math.min(100, Math.round((p.pos / Math.max(1, totalChars)) * 100)) : 0;
        const gone = left.includes(player.id) && !p?.finished;
        const color = LANE_COLORS[i % LANE_COLORS.length];
        const isMe = player.id === meId;
        return (
          <div key={player.id} role="listitem" style={{ opacity: gone ? 0.5 : 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
              <span style={{ fontWeight: 800, fontSize: 14, display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                <span
                  aria-hidden
                  style={{
                    width: 22,
                    height: 22,
                    flexShrink: 0,
                    borderRadius: 999,
                    background: color,
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 10,
                    fontWeight: 900,
                  }}
                >
                  {initials(player.name)}
                </span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{player.name}</span>
                {isMe && <span className="pill">You</span>}
                <RatingBadge rating={player.rating} games={player.games} showTier={false} />
              </span>
              <span className="sub" style={{ fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" }}>
                {gone
                  ? "Left the race"
                  : p?.finished
                    ? `Finished · ${((p.finishMs ?? 0) / 1000).toFixed(1)}s · ${p.wpm} WPM`
                    : `${p?.wpm ?? 0} WPM`}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${player.name} progress`}
              style={{ height: 12, borderRadius: 999, background: "var(--soft)", overflow: "hidden" }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${pct}%`,
                  background: color,
                  borderRadius: 999,
                  transition: "width 0.25s linear",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
