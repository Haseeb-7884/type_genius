"use client";

import { useState } from "react";
import Link from "next/link";
import { DEFAULT_RACE_CONFIG, type RaceSnapshot } from "@/lib/races/types";
import { RatingBadge } from "./rating-badge";
import { initials, LANE_COLORS } from "./race-track";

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
    <div className="card" aria-live="polite">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22 }}>
            {found ? "Opponent found — starting shortly…" : othersWaiting ? "Looking for a closer match…" : "Waiting for opponents…"}
          </h2>
          <p className="sub" style={{ margin: "6px 0 0", maxWidth: 560 }}>
            {found
              ? "The race begins in a few seconds. More players near your skill can still join, up to 5."
              : "We match you with racers near your skill rating. Your search range widens the longer you wait, so a race always starts."}
          </p>
        </div>
        <span className="pill" style={{ fontSize: 12 }}>
          {waiting.length}/{DEFAULT_RACE_CONFIG.maxPlayers} in lobby
        </span>
      </div>

      <div
        style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: "14px 0 0", fontSize: 13 }}
        aria-label="Your search range"
      >
        {me && <RatingBadge rating={me.rating} games={me.games} size="md" />}
        <span className="sub" style={{ fontWeight: 700 }}>
          {Number.isFinite(band) ? `Searching within ±${band} rating` : "Searching all skill levels"}
        </span>
      </div>

      <div style={{ display: "grid", gap: 8, margin: "18px 0" }} role="list" aria-label="Players in the lobby">
        {waiting.map((p, i) => {
          const inRange = matched.includes(p.id);
          return (
            <div
              key={p.id}
              role="listitem"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 12px",
                border: "1px solid var(--line)",
                borderRadius: 12,
                background: p.id === me?.id ? "var(--soft)" : "transparent",
                opacity: inRange ? 1 : 0.55,
              }}
            >
              <span
                aria-hidden
                style={{
                  width: 30,
                  height: 30,
                  flexShrink: 0,
                  borderRadius: 999,
                  background: LANE_COLORS[i % LANE_COLORS.length],
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 12,
                  fontWeight: 900,
                }}
              >
                {initials(p.name)}
              </span>
              <span style={{ fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
              {p.id === me?.id && <span className="pill">You</span>}
              <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
                {!inRange && (
                  <span className="sub" style={{ fontSize: 12 }}>
                    outside your range
                  </span>
                )}
                <RatingBadge rating={p.rating} games={p.games} />
              </span>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" onClick={copyInvite}>
          {copied ? "Link copied" : "Copy invite link"}
        </button>
        <Link href={practiceHref} className="btn">
          Practice while you wait
        </Link>
        <button className="btn" onClick={onLeave}>
          Leave lobby
        </button>
      </div>
    </div>
  );
}
