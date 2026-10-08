"use client";

import { raceWasCounted } from "@/lib/races/engine";
import { PROVISIONAL_GAMES, tierFor } from "@/lib/races/rating";
import type { SavedRatingChange } from "@/lib/races/rating-store";
import { xpForRace } from "@/lib/xp";
import type { RaceSnapshot } from "@/lib/races/types";
import Link from "next/link";
import { RatingBadge } from "./rating-badge";
import { initials, LANE_COLORS, ordinal } from "./race-track";

interface RaceResultsProps {
  snapshot: RaceSnapshot;
  signedIn: boolean;
  /** This race's rating update; null while it's still being applied. */
  ratingChange: SavedRatingChange | null;
  onAgain: () => void;
  onExit: () => void;
}

function RatingUpdate({ change }: { change: SavedRatingChange | null }) {
  if (!change) {
    return (
      <p className="sub" style={{ margin: "12px 0 0", fontSize: 13 }}>
        Updating your rating…
      </p>
    );
  }
  const before = tierFor(change.before);
  const after = tierFor(change.after);
  const tierNote =
    after.index > before.index ? `Promoted to ${after.name}!` : after.index < before.index ? `Dropped to ${after.name}.` : null;
  const sign = change.delta > 0 ? "+" : change.delta < 0 ? "−" : "±";
  return (
    <div style={{ margin: "14px 0 0" }} role="status">
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span className="sub" style={{ fontSize: 12, fontWeight: 800 }}>
          RATING
        </span>
        <RatingBadge rating={change.before} />
        <span aria-hidden>→</span>
        <RatingBadge rating={change.after} games={change.games} />
        <strong style={{ color: change.delta > 0 ? "var(--good)" : change.delta < 0 ? "var(--bad)" : "inherit" }}>
          {sign}
          {Math.abs(change.delta)}
        </strong>
        {tierNote && <strong>{tierNote}</strong>}
      </div>
      {change.provisional && (
        <p className="sub" style={{ margin: "6px 0 0", fontSize: 12 }}>
          Provisional rating — your first {PROVISIONAL_GAMES} races move it faster while we find your level ({change.games} of{" "}
          {PROVISIONAL_GAMES} done).
        </p>
      )}
      {!change.saved && (
        <p className="sub" style={{ margin: "6px 0 0", fontSize: 12 }}>
          Couldn&apos;t save this to your account right now — it&apos;s kept on this device.
        </p>
      )}
    </div>
  );
}

export function RaceResults({ snapshot, signedIn, ratingChange, onAgain, onExit }: RaceResultsProps) {
  const { standings, me, race } = snapshot;
  const mine = standings.find((s) => s.id === me?.id);
  if (!mine || !race || !me) return null;

  const counted = raceWasCounted(standings, me.id);
  const won = mine.finished && mine.placement === 1;
  const headline = !counted
    ? "Your opponents left"
    : !mine.finished
      ? "Race over"
      : won
        ? "You won!"
        : `You finished ${ordinal(mine.placement)}`;
  const xp = counted && signedIn ? xpForRace(mine) : 0;
  const percentOf = (pos: number) => Math.round((pos / race.text.length) * 100);

  return (
    <div className="card" aria-live="polite">
      <span className="pill">{counted ? "RACE RESULT" : "NOT COUNTED"}</span>
      <h2 style={{ margin: "10px 0 4px", fontSize: 28 }}>{headline}</h2>
      <p className="sub" style={{ margin: 0 }}>
        {!counted
          ? "Nobody else typed, so this race isn't saved or scored."
          : mine.finished
            ? `${mine.wpm} WPM at ${mine.accuracy}% accuracy in ${((mine.finishMs ?? 0) / 1000).toFixed(1)}s.`
            : mine.pos > 0
              ? `You didn't reach the end of the text before the race closed — you got ${percentOf(mine.pos)}% of the way at ${mine.wpm} WPM, ${mine.accuracy}% accuracy.`
              : "You didn't type anything before the race closed."}
        {xp > 0 && <strong style={{ color: "var(--brand)" }}> +{xp} XP</strong>}
      </p>
      {counted && <RatingUpdate change={ratingChange} />}

      <div style={{ margin: "18px 0", display: "grid", gap: 8 }} role="list" aria-label="Final standings">
        {standings.map((s) => {
          const slot = race.players.findIndex((p) => p.id === s.id);
          return (
            <div
              key={s.id}
              role="listitem"
              style={{
                display: "grid",
                gridTemplateColumns: "44px 1fr auto",
                alignItems: "center",
                gap: 10,
                padding: "10px 12px",
                border: "1px solid var(--line)",
                borderRadius: 12,
                background: s.id === me.id ? "var(--soft)" : "transparent",
              }}
            >
              <span style={{ fontWeight: 900, fontSize: 16 }}>{ordinal(s.placement)}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                <span
                  aria-hidden
                  style={{
                    width: 26,
                    height: 26,
                    flexShrink: 0,
                    borderRadius: 999,
                    background: LANE_COLORS[(slot < 0 ? 0 : slot) % LANE_COLORS.length],
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 10,
                    fontWeight: 900,
                  }}
                >
                  {initials(s.name)}
                </span>
                <span style={{ fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</span>
                {s.id === me.id && <span className="pill">You</span>}
                {slot >= 0 && <RatingBadge rating={race.players[slot].rating} games={race.players[slot].games} showTier={false} />}
              </span>
              <span className="sub" style={{ fontSize: 13, fontWeight: 700, textAlign: "right" }}>
                {s.finished
                  ? `${s.wpm} WPM · ${s.accuracy}%`
                  : `${s.left ? "Left the race" : "Did not finish"} · ${percentOf(s.pos)}%${s.wpm > 0 ? ` · ${s.wpm} WPM` : ""}`}
              </span>
            </div>
          );
        })}
      </div>

      {!signedIn && counted && (
        <p className="sub" style={{ fontSize: 13, margin: "0 0 14px" }}>
          <Link href="/login?next=/races" style={{ color: "var(--brand)", fontWeight: 800 }}>
            Sign in
          </Link>{" "}
          to earn XP for races and keep your race history on every device.
        </p>
      )}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn btn-primary" onClick={onAgain}>
          Race again
        </button>
        <button className="btn" onClick={onExit}>
          Back to races
        </button>
      </div>
    </div>
  );
}
