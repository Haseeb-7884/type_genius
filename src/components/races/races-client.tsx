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
import type { ResultVerdict } from "@/lib/anticheat/verdict";
import { RaceArena } from "./race-arena";
import { RaceLobby } from "./race-lobby";
import { RaceResults } from "./race-results";
import { RaceStatsPanel } from "./race-stats-panel";
import { ArrowRightIcon } from "@/components/dashboard/icons";
import { cssVars, initials, LANE_COLORS } from "./race-track";
import { RatingBadge, tierColor } from "./rating-badge";
import "./races.css";

const NICKNAME_KEY = "tg_race_nickname";
/** How long the rating update waits for the account to verify a race before carrying on. */
const SUBMIT_WAIT_MS = 8000;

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
    title: "Get matched by skill",
    body: `Hit “Find a race”. You're matched with racers close to your rating — the longer you wait, the wider the search, so a race always starts. Up to ${DEFAULT_RACE_CONFIG.maxPlayers} racers.`,
  },
  { title: "Same text, same start", body: "Everyone gets the exact same passage and the same GO signal. Typing unlocks only when the countdown ends." },
  {
    title: "Race, rise, repeat",
    body: "First to finish wins. Every counted race moves your rating — beating higher-rated racers lifts it more. Leaving mid-race counts as a loss.",
  },
];

// Decorative lanes for the hub's "Example race" card (not real players).
const PREVIEW = [
  { name: "Maya", wpm: 72, to: 0.92, dur: 6.4, color: LANE_COLORS[1] },
  { name: "Alex", wpm: 64, to: 0.78, dur: 7.2, color: LANE_COLORS[0], me: true },
  { name: "Leo", wpm: 58, to: 0.64, dur: 8, color: LANE_COLORS[2] },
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
    <div className="rc-root">
      <div className="wrap">
        <header className="rc-head">
          <span className="rc-eyebrow">Play &amp; Compete · Live races</span>
          <h1 className="rc-h1">Live multiplayer typing races</h1>
          <p className="rc-lead">
            Race other typists in real time. Everyone types the same text — the first to finish wins. You&apos;re matched
            with racers near your skill level and every race moves your rating. Free, no account needed — sign in to keep
            your rating on every device.
          </p>
        </header>

        {isClient ? (
          <div className="rc-stack">
            <RacesApp />
          </div>
        ) : (
          <div className="rc-card" style={{ minHeight: 220 }} aria-busy="true">
            <p className="rc-sub" style={{ margin: 0 }}>
              Loading races…
            </p>
          </div>
        )}

        <section className="rc-how" aria-labelledby="rc-how-title">
          <h2 id="rc-how-title" className="rc-h2">
            How live typing races work
          </h2>
          <div className="rc-steps">
            {STEPS.map((step, i) => (
              <div key={step.title} className="rc-step">
                <span className="rc-step-num" aria-hidden>
                  {i + 1}
                </span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            ))}
          </div>
          <div className="rc-tiers-card">
            <h3>Ratings &amp; tiers</h3>
            <p>
              Everyone starts at {START_RATING}. Your first {PROVISIONAL_GAMES} races are provisional and move your rating
              faster while we find your level.
            </p>
            <ul className="rc-tiers">
              {TIERS.map((t) => (
                <li key={t.name} className="rc-tier" style={cssVars({ "--tier": tierColor(t.min) })}>
                  <b>{t.name}</b>
                  <span>{t.min === 0 ? `below ${TIERS[1].min}` : `${t.min}+`}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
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
  // What the account decided about the latest race's keystroke proof.
  const [raceVerdict, setRaceVerdict] = useState<{ raceId: string; verdict: ResultVerdict } | null>(null);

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
        const { entry, submitted } = recordRace(outcome, nameRef.current);
        setHistory((prev) => mergeRaceHistory([entry], prev));
        // A rating gain needs the account to have verified this race first
        // (lib/anticheat), so the rating update waits for that answer — but
        // never for long: a slow connection must not hold the result screen.
        const patient = Promise.race([
          submitted,
          new Promise<ResultVerdict>((resolve) => setTimeout(() => resolve({ status: "unavailable" }), SUBMIT_WAIT_MS)),
        ]);
        void patient.then((verdict) => {
          setRaceVerdict({ raceId: outcome.raceId, verdict });
          return commit(outcome, verdict.status === "unverified").then((change) =>
            setRatingResult({ raceId: outcome.raceId, change, forfeit: outcome.forfeit })
          );
        });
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
          verdict={raceVerdict && raceVerdict.raceId === snapshot.race?.id ? raceVerdict.verdict : null}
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
      <section className="rc-card rc-hero">
        <div className="rc-hero-main">
          <h2 className="rc-h2">Ready to race?</h2>
          <p className="rc-sub">
            You&apos;ll be matched with up to {DEFAULT_RACE_CONFIG.maxPlayers - 1} other typists near your skill level who are
            looking for a race right now. The more people searching, the faster it starts.
          </p>

          {ratingResult?.forfeit && (
            <p role="status" className="rc-alert">
              You left the last race, which counts as a loss: rating {ratingResult.change.before} → {ratingResult.change.after}{" "}
              ({ratingResult.change.delta > 0 ? "+" : ratingResult.change.delta < 0 ? "−" : "±"}
              {Math.abs(ratingResult.change.delta)}).
            </p>
          )}

          <div className="rc-rating-row">
            <span className="rc-label">Your rating</span>
            {ratingReady ? (
              <>
                <RatingBadge rating={rating.rating} games={rating.games} size="md" />
                <span className="rc-small">
                  {isProvisional(rating.games)
                    ? `Provisional · ${rating.games}/${PROVISIONAL_GAMES} rated races`
                    : `Peak ${rating.peak} · ${rating.games} rated races`}
                </span>
              </>
            ) : (
              <span className="rc-small">Loading your rating…</span>
            )}
          </div>

          {user ? (
            <p className="rc-racing-as">
              Racing as <strong>{displayName}</strong>
            </p>
          ) : (
            <label className="rc-field">
              <span className="rc-label">Your nickname</span>
              <input
                className="rc-input"
                value={nickname}
                onChange={(e) => updateNickname(e.target.value.slice(0, 16))}
                maxLength={16}
                autoComplete="off"
                spellCheck={false}
              />
            </label>
          )}

          <button
            type="button"
            className="tg-btn tg-btn-primary tg-btn-lg"
            disabled={connecting || loading || !ratingReady || displayName.trim().length === 0}
            onClick={findRace}
          >
            {connecting ? (
              "Connecting…"
            ) : (
              <>
                Find a race <ArrowRightIcon aria-hidden width={18} height={18} />
              </>
            )}
          </button>

          {client.transportKind === "local" && (
            <p className="rc-note">
              <strong>Local mode:</strong> live races aren&apos;t connected to the internet in this setup, so you can only race
              other tabs open in this same browser.
            </p>
          )}
          {snapshot.error && (
            <p role="alert" className="rc-alert">
              {snapshot.error}
            </p>
          )}
        </div>

        <div className="rc-preview" aria-hidden>
          <div className="rc-preview-head">
            <span className="rc-label">Example race</span>
            <span className="rc-tag rc-tag-muted">Illustration</span>
          </div>
          <div className="rc-lanes">
            {PREVIEW.map((p) => (
              <div key={p.name} className="rc-lane" style={cssVars({ "--lane": p.color, "--to": p.to, "--dur": `${p.dur}s` })}>
                <div className="rc-lane-head">
                  <span className="rc-lane-who">
                    <span className="rc-avatar" style={cssVars({ "--sz": "24px" })}>
                      {initials(p.name)}
                    </span>
                    <span className="rc-lane-name">{p.name}</span>
                    {p.me && <span className="rc-you">You</span>}
                  </span>
                  <span className="rc-lane-stat">{p.wpm} WPM</span>
                </div>
                <div className="rc-bar">
                  <div className="rc-fill" />
                </div>
              </div>
            ))}
          </div>
          <p className="rc-small" style={{ margin: "18px 0 0" }}>
            Everyone types the same text. First to finish wins.
          </p>
        </div>
      </section>

      <RaceStatsPanel history={history} rating={rating} />
    </>
  );
}
