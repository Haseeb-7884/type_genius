"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useUser } from "@/lib/supabase/use-user";
import { useDashboardBase } from "@/lib/dashboard-base";
import { useIsClient } from "@/lib/use-is-client";
import { useRace } from "@/lib/races/use-race";
import {
  fetchRemoteRaceHistory,
  getLocalRaceHistory,
  mergeRaceHistory,
  recordRace,
  type RaceHistoryEntry,
} from "@/lib/races/history";
import { isProvisional, PROVISIONAL_GAMES, START_RATING, TIERS } from "@/lib/races/rating";
import type { SavedRatingChange } from "@/lib/races/rating-store";
import { useRaceRating } from "@/lib/races/use-race-rating";
import { DEFAULT_RACE_CONFIG } from "@/lib/races/types";
import { RaceArena } from "./race-arena";
import { RaceLobby } from "./race-lobby";
import { RaceResults } from "./race-results";
import { RaceStatsPanel } from "./race-stats-panel";
import { RatingBadge } from "./rating-badge";

const NICKNAME_KEY = "tg_race_nickname";

function accountName(user: User): string {
  const meta = user.user_metadata as { full_name?: string; name?: string } | undefined;
  return meta?.full_name || meta?.name || user.email?.split("@")[0] || "Racer";
}

function initialNickname(): string {
  try {
    const saved = localStorage.getItem(NICKNAME_KEY);
    if (saved) return saved;
  } catch {
    // Storage unavailable — fall through to a fresh guest name.
  }
  return `Guest${Math.floor(1000 + Math.random() * 9000)}`;
}

const STEPS = [
  {
    title: "1 · Get matched by skill",
    body: `Hit “Find a race”. You're matched with racers close to your rating — the longer you wait, the wider the search, so a race always starts. Up to ${DEFAULT_RACE_CONFIG.maxPlayers} racers.`,
  },
  { title: "2 · Same text, same start", body: "Everyone gets the exact same passage and the same GO signal. Typing unlocks only when the countdown ends." },
  {
    title: "3 · Race, rise, repeat",
    body: "First to finish wins. Every counted race moves your rating — beating higher-rated racers lifts it more. Leaving mid-race counts as a loss.",
  },
  {
    title: "Ratings & tiers",
    body: `Everyone starts at ${START_RATING}. ${TIERS.map((t) => (t.min === 0 ? `${t.name} below ${TIERS[1].min}` : `${t.name} ${t.min}+`)).join(" · ")}. Your first ${PROVISIONAL_GAMES} races are provisional and move your rating faster.`,
  },
];

/**
 * Live Multiplayer Typing Races (Phase 2, item 5). The heading and the
 * "how it works" copy render on the server (indexable); everything
 * interactive mounts after hydration, because it reads localStorage and
 * opens a realtime connection — see useIsClient().
 */
export function RacesClient() {
  const isClient = useIsClient();
  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">LIVE RACES</span>
      <h1 style={{ margin: "10px 0 6px" }}>Live Multiplayer Typing Races</h1>
      <p className="sub" style={{ marginBottom: 22, maxWidth: 620 }}>
        Race other typists in real time. Everyone types the same text — the first to finish wins. You&apos;re matched with
        racers near your skill level and every race moves your rating. Free, no account needed — sign in to keep your
        rating on every device.
      </p>

      {isClient ? (
        <RacesApp />
      ) : (
        <div className="card" style={{ minHeight: 180 }} aria-busy="true">
          <p className="sub" style={{ margin: 0 }}>
            Loading races…
          </p>
        </div>
      )}

      <h2 style={{ margin: "34px 0 14px", fontSize: 20 }}>How live typing races work</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "var(--space-4)" }}>
        {STEPS.map((s) => (
          <div key={s.title} className="card">
            <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>{s.title}</h3>
            <p className="sub" style={{ margin: 0, fontSize: 14 }}>
              {s.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function RacesApp() {
  const { client, snapshot } = useRace();
  const { user, loading } = useUser();
  const base = useDashboardBase();
  const [nickname, setNickname] = useState(initialNickname);
  const [history, setHistory] = useState<RaceHistoryEntry[]>(() => getLocalRaceHistory());
  const { rating, ready: ratingReady, commit } = useRaceRating(user?.id ?? null, loading);
  // The rating change of the latest counted race (also set when you forfeit).
  const [ratingResult, setRatingResult] = useState<{ raceId: string; change: SavedRatingChange; forfeit: boolean } | null>(null);

  const displayName = user ? accountName(user) : nickname;
  const nameRef = useRef(displayName);
  useEffect(() => {
    nameRef.current = displayName;
  }, [displayName]);

  // Save every counted race the moment it ends (the client only fires this
  // for races where an opponent actually typed), and apply its rating change.
  useEffect(
    () =>
      client.onFinish((outcome) => {
        const entry = recordRace(outcome, nameRef.current);
        setHistory((prev) => mergeRaceHistory([entry], prev));
        void commit(outcome).then((change) => setRatingResult({ raceId: outcome.raceId, change, forfeit: outcome.forfeit }));
      }),
    [client, commit]
  );

  function findRace() {
    setRatingResult(null);
    void client.join(displayName, rating);
  }

  // Signed in: pull this account's races from every device and merge them in.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchRemoteRaceHistory().then((remote) => {
      if (active && remote.length > 0) setHistory((prev) => mergeRaceHistory(prev, remote));
    });
    return () => {
      active = false;
    };
  }, [userId]);

  function updateNickname(value: string) {
    setNickname(value);
    try {
      localStorage.setItem(NICKNAME_KEY, value);
    } catch {
      // Storage unavailable — the name just won't be remembered.
    }
  }

  const { phase } = snapshot;

  if (phase === "lobby") {
    return <RaceLobby snapshot={snapshot} practiceHref={`${base}/test`} onLeave={() => client.leave()} />;
  }
  if (phase === "countdown" || phase === "racing") {
    return <RaceArena snapshot={snapshot} client={client} onLeave={() => client.leave()} />;
  }
  if (phase === "finished") {
    return (
      <>
        <RaceResults
          snapshot={snapshot}
          signedIn={Boolean(user)}
          ratingChange={ratingResult && ratingResult.raceId === snapshot.race?.id ? ratingResult.change : null}
          onAgain={findRace}
          onExit={() => client.leave()}
        />
        <RaceStatsPanel history={history} rating={rating} />
      </>
    );
  }

  const connecting = phase === "connecting";
  return (
    <>
      <div className="card">
        <h2 style={{ margin: "0 0 6px", fontSize: 22 }}>Ready to race?</h2>
        <p className="sub" style={{ margin: "0 0 16px", maxWidth: 540 }}>
          You&apos;ll be matched with up to {DEFAULT_RACE_CONFIG.maxPlayers - 1} other typists near your skill level who are
          looking for a race right now. The more people searching, the faster it starts.
        </p>

        {ratingResult?.forfeit && (
          <p role="status" style={{ margin: "0 0 16px", fontSize: 14, color: "var(--bad)", fontWeight: 700 }}>
            You left the last race, which counts as a loss: rating {ratingResult.change.before} → {ratingResult.change.after}{" "}
            ({ratingResult.change.delta > 0 ? "+" : ratingResult.change.delta < 0 ? "−" : "±"}
            {Math.abs(ratingResult.change.delta)}).
          </p>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", margin: "0 0 16px" }}>
          <span className="sub" style={{ fontSize: 12, fontWeight: 800 }}>
            YOUR RATING
          </span>
          {ratingReady ? (
            <>
              <RatingBadge rating={rating.rating} games={rating.games} size="md" />
              <span className="sub" style={{ fontSize: 12 }}>
                {isProvisional(rating.games)
                  ? `Provisional · ${rating.games}/${PROVISIONAL_GAMES} rated races`
                  : `Peak ${rating.peak} · ${rating.games} rated races`}
              </span>
            </>
          ) : (
            <span className="sub" style={{ fontSize: 12 }}>
              Loading your rating…
            </span>
          )}
        </div>

        {user ? (
          <p style={{ margin: "0 0 16px", fontSize: 14 }}>
            Racing as <strong>{displayName}</strong>
          </p>
        ) : (
          <label style={{ display: "block", margin: "0 0 16px", maxWidth: 320 }}>
            <span className="sub" style={{ display: "block", fontSize: 12, fontWeight: 800, marginBottom: 6 }}>
              YOUR NICKNAME
            </span>
            <input
              value={nickname}
              onChange={(e) => updateNickname(e.target.value.slice(0, 16))}
              maxLength={16}
              autoComplete="off"
              spellCheck={false}
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: 10,
                border: "1px solid var(--line)",
                background: "var(--card)",
                color: "var(--text)",
              }}
            />
          </label>
        )}

        <button
          className="btn btn-primary"
          disabled={connecting || loading || !ratingReady || displayName.trim().length === 0}
          onClick={findRace}
        >
          {connecting ? "Connecting…" : "Find a race"}
        </button>

        {client.transportKind === "local" && (
          <p className="sub" style={{ fontSize: 12, margin: "14px 0 0" }}>
            <strong>Local mode:</strong> live races aren&apos;t connected to the internet in this setup, so you can only race
            other tabs open in this same browser.
          </p>
        )}
        {snapshot.error && (
          <p role="alert" style={{ color: "var(--bad)", fontSize: 13, margin: "14px 0 0" }}>
            {snapshot.error}
          </p>
        )}
      </div>

      <RaceStatsPanel history={history} rating={rating} />
    </>
  );
}
