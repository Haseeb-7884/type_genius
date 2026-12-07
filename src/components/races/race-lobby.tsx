"use client";

import { useState } from "react";
import Link from "next/link";
import { DEFAULT_RACE_CONFIG, type RaceSnapshot } from "@/lib/races/types";
import { CheckIcon } from "@/components/dashboard/icons";
import { RatingBadge } from "./rating-badge";
import { cssVars, initials, LANE_COLORS } from "./race-track";

interface RaceLobbyProps {
  snapshot: RaceSnapshot;
  practiceHref: string;
  onLeave: () => void;
}

export function RaceLobby({ snapshot, practiceHref, onLeave }: RaceLobbyProps) {
  const { waiting, matched, band, me } = snapshot;
  const [copied, setCopied] = useState(false);
  const found = matched.length >= DEFAULT_RACE_CONFIG.minPlayers;
  const othersWaiting = waiting.length > matched.length;

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked — the address bar link still works.
    }
  }

  return (
    <section className="rc-card" aria-live="polite">
      <div className="rc-lobby-head">
        <div className="rc-status">
          <span className={`rc-status-icon${found ? " is-found" : ""}`} aria-hidden>
            {found ? <CheckIcon width={22} height={22} /> : <span className="rc-spinner" />}
          </span>
          <div>
            <h2 className="rc-h2">
              {found ? "Opponent found — starting shortly…" : othersWaiting ? "Looking for a closer match…" : "Waiting for opponents…"}
            </h2>
            <p className="rc-sub" style={{ maxWidth: 560 }}>
              {found
                ? "The race begins in a few seconds. More players near your skill can still join, up to 5."
                : "We match you with racers near your skill rating. Your search range widens the longer you wait, so a race always starts."}
            </p>
          </div>
        </div>
        <span className="rc-tag rc-tag-muted">
          {waiting.length}/{DEFAULT_RACE_CONFIG.maxPlayers} in lobby
        </span>
      </div>

      <div className="rc-range" aria-label="Your search range">
        {me && <RatingBadge rating={me.rating} games={me.games} size="md" />}
        <span>{Number.isFinite(band) ? `Searching within ±${band} rating` : "Searching all skill levels"}</span>
      </div>

      <ul className="rc-players" aria-label="Players in the lobby">
        {waiting.map((p, i) => {
          const inRange = matched.includes(p.id);
          const isMe = p.id === me?.id;
          return (
            <li key={p.id} className={`rc-player${isMe ? " is-me" : ""}${inRange ? "" : " is-out"}`}>
              <span aria-hidden className="rc-avatar" style={cssVars({ "--lane": LANE_COLORS[i % LANE_COLORS.length] })}>
                {initials(p.name)}
              </span>
              <span className="rc-player-name">{p.name}</span>
              {isMe && <span className="rc-you">You</span>}
              <span className="rc-player-end">
                {!inRange && <span className="rc-small">outside your range</span>}
                <RatingBadge rating={p.rating} games={p.games} />
              </span>
            </li>
          );
        })}
      </ul>

      <div className="rc-actions">
        <button type="button" className="tg-btn tg-btn-secondary" onClick={copyInvite}>
          {copied ? "Link copied" : "Copy invite link"}
        </button>
        <Link href={practiceHref} className="tg-btn tg-btn-secondary">
          Practice while you wait
        </Link>
        <button type="button" className="tg-btn tg-btn-secondary" onClick={onLeave}>
          Leave lobby
        </button>
      </div>
    </section>
  );
}
