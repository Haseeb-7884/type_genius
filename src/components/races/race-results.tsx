"use client";

import { raceWasCounted } from "@/lib/races/engine";
import { PROVISIONAL_GAMES, tierFor } from "@/lib/races/rating";
import type { SavedRatingChange } from "@/lib/races/rating-store";
import { xpForRace } from "@/lib/xp";
import { reasonText, type ResultVerdict } from "@/lib/anticheat/verdict";
import type { RaceSnapshot } from "@/lib/races/types";
import Link from "next/link";
import { FlagIcon, TrophyIcon } from "@/components/dashboard/icons";
import { RatingBadge } from "./rating-badge";
import { cssVars, initials, LANE_COLORS, ordinal } from "./race-track";

interface RaceResultsProps {
  snapshot: RaceSnapshot;
  signedIn: boolean;
  /** This race's rating update; null while it's still being applied. */
  ratingChange: SavedRatingChange | null;
  /** What the account decided about this race's keystroke proof; null while unknown (or for guests). */
  verdict?: ResultVerdict | null;
  onAgain: () => void;
  onExit: () => void;
}

function RatingUpdate({ change }: { change: SavedRatingChange | null }) {
  if (!change) {
    return (
      <div className="rc-rating-update">
        <p className="rc-small" style={{ margin: 0 }}>
          Updating your rating…
        </p>
      </div>
    );
  }
  const before = tierFor(change.before);
  const after = tierFor(change.after);
  const tierNote =
    after.index > before.index ? `Promoted to ${after.name}!` : after.index < before.index ? `Dropped to ${after.name}.` : null;
  const sign = change.delta > 0 ? "+" : change.delta < 0 ? "−" : "±";
  return (
    <div className="rc-rating-update" role="status">
      <div className="rc-rating-change">
        <span className="rc-label">Rating</span>
        <RatingBadge rating={change.before} />
        <span aria-hidden>→</span>
        <RatingBadge rating={change.after} games={change.games} />
        <strong className={`rc-delta${change.delta > 0 ? " is-up" : change.delta < 0 ? " is-down" : ""}`}>
          {sign}
          {Math.abs(change.delta)}
        </strong>
        {tierNote && <strong>{tierNote}</strong>}
      </div>
      {change.provisional && (
        <p className="rc-small" style={{ margin: "8px 0 0" }}>
          Provisional rating — your first {PROVISIONAL_GAMES} races move it faster while we find your level ({change.games} of{" "}
          {PROVISIONAL_GAMES} done).
        </p>
      )}
      {change.unverified ? (
        <p className="rc-small" style={{ margin: "8px 0 0" }}>
          This race wasn&apos;t verified, so the win can&apos;t raise your rating.
        </p>
      ) : (
        !change.saved && (
          <p className="rc-small" style={{ margin: "8px 0 0" }}>
            Couldn&apos;t save this to your account right now — it&apos;s kept on this device.
          </p>
        )
      )}
    </div>
  );
}

export function RaceResults({ snapshot, signedIn, ratingChange, verdict = null, onAgain, onExit }: RaceResultsProps) {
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
    <section className="rc-card" aria-live="polite">
      <span className={`rc-tag${counted ? "" : " rc-tag-muted"}`}>{counted ? "Race result" : "Not counted"}</span>
      <div className="rc-result-head">
        <span className={`rc-medal${won ? " is-win" : ""}`} aria-hidden>
          {counted && mine.finished ? <TrophyIcon width={28} height={28} /> : <FlagIcon width={28} height={28} />}
        </span>
        <h2 className="rc-result-h">{headline}</h2>
      </div>
      <p className="rc-sub">
        {!counted
          ? "Nobody else typed, so this race isn't saved or scored."
          : mine.finished
            ? `${mine.wpm} WPM at ${mine.accuracy}% accuracy in ${((mine.finishMs ?? 0) / 1000).toFixed(1)}s.`
            : mine.pos > 0
              ? `You didn't reach the end of the text before the race closed — you got ${percentOf(mine.pos)}% of the way at ${mine.wpm} WPM, ${mine.accuracy}% accuracy.`
              : "You didn't type anything before the race closed."}
        {xp > 0 && <strong className="rc-xp"> +{xp} XP</strong>}
      </p>
      {counted && <RatingUpdate change={ratingChange} />}
      {counted && signedIn && verdict && (verdict.status === "verified" || verdict.status === "unverified") && (
        <p role="status" className={`rc-verdict ${verdict.status === "verified" ? "is-ok" : "is-bad"}`}>
          {verdict.status === "verified"
            ? "✓ Verified — this race counts toward your rating."
            : `Not verified: ${verdict.reasons.length ? reasonText(verdict.reasons[0]) : "it didn't pass the integrity check"}.`}
        </p>
      )}

      <ul className="rc-standings" aria-label="Final standings">
        {standings.map((s, i) => {
          const slot = race.players.findIndex((p) => p.id === s.id);
          return (
            <li key={s.id} className={`rc-stand${s.id === me.id ? " is-me" : ""}`} style={cssVars({ "--i": i })}>
              <span className={`rc-place${s.finished && s.placement === 1 ? " is-first" : ""}`}>{ordinal(s.placement)}</span>
              <span className="rc-stand-who">
                <span
                  aria-hidden
                  className="rc-avatar"
                  style={cssVars({ "--sz": "28px", "--lane": LANE_COLORS[(slot < 0 ? 0 : slot) % LANE_COLORS.length] })}
                >
                  {initials(s.name)}
                </span>
                <span className="rc-lane-name">{s.name}</span>
                {s.id === me.id && <span className="rc-you">You</span>}
                {slot >= 0 && <RatingBadge rating={race.players[slot].rating} games={race.players[slot].games} showTier={false} />}
              </span>
              <span className="rc-stand-stat">
                {s.finished
                  ? `${s.wpm} WPM · ${s.accuracy}%`
                  : `${s.left ? "Left the race" : "Did not finish"} · ${percentOf(s.pos)}%${s.wpm > 0 ? ` · ${s.wpm} WPM` : ""}`}
              </span>
            </li>
          );
        })}
      </ul>

      {!signedIn && counted && (
        <p className="rc-signin">
          <Link href="/login?next=/races">Sign in</Link> to earn XP for races and keep your race history on every device.
        </p>
      )}

      <div className="rc-actions">
        <button type="button" className="tg-btn tg-btn-primary" onClick={onAgain}>
          Race again
        </button>
        <button type="button" className="tg-btn tg-btn-secondary" onClick={onExit}>
          Back to races
        </button>
      </div>
    </section>
  );
}
