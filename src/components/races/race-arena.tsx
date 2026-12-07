"use client";

import { useEffect, useMemo, useState } from "react";
import { computeStandings } from "@/lib/races/engine";
import type { RaceClient } from "@/lib/races/client";
import type { RaceSnapshot } from "@/lib/races/types";
import { CheckIcon } from "@/components/dashboard/icons";
import { RaceTrack, ordinal } from "./race-track";
import { RaceTyper } from "./race-typer";

function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function Countdown({ startAt }: { startAt: number }) {
  const now = useNow(100);
  const seconds = Math.max(1, Math.ceil((startAt - now) / 1000));
  return (
    <div role="timer" aria-live="assertive" className="rc-banner">
      <div className="rc-label">Race starts in</div>
      {/* Keyed by the number so the tick animation replays every second. */}
      <span key={seconds} className="rc-count-num">
        {seconds}
      </span>
      <p className="rc-small">Get your hands on the home row — typing unlocks at GO.</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rc-tile">
      <div className="rc-tile-value">{value}</div>
      <div className="rc-tile-label">{label}</div>
    </div>
  );
}

interface RaceArenaProps {
  snapshot: RaceSnapshot;
  client: RaceClient;
  onLeave: () => void;
}

export function RaceArena({ snapshot, client, onLeave }: RaceArenaProps) {
  const { race, me, progress, left } = snapshot;
  const racing = snapshot.phase === "racing";

  const standings = useMemo(
    () => (race ? computeStandings(race.players, progress, left) : []),
    [race, progress, left]
  );
  if (!race || !me) return null;

  const mine = progress[me.id];
  const myPlace = standings.find((s) => s.id === me.id)?.placement ?? 1;
  const iFinished = mine?.finished ?? false;

  return (
    <section className="rc-card">
      {!racing && <Countdown startAt={race.startAt} />}
      {racing && !iFinished && (
        <div className="rc-banner">
          <span className="rc-go">GO!</span>
        </div>
      )}
      {iFinished && (
        <div className="rc-banner">
          <p className="rc-banner-title">
            <CheckIcon aria-hidden width={22} height={22} style={{ verticalAlign: "-4px", marginRight: 8, color: "var(--good-text)" }} />
            You finished {ordinal(myPlace)} — {((mine.finishMs ?? 0) / 1000).toFixed(1)}s
          </p>
          <p className="rc-small">Waiting for the other racers to finish…</p>
        </div>
      )}

      <div className="rc-arena-tiles">
        <Stat label="WPM" value={mine?.wpm ?? 0} />
        <Stat label="Accuracy" value={`${mine?.accuracy ?? 100}%`} />
        <Stat label="Place" value={ordinal(myPlace)} />
        <Stat label="Progress" value={`${Math.round(((mine?.pos ?? 0) / race.text.length) * 100)}%`} />
      </div>

      <RaceTrack players={race.players} progress={progress} left={left} meId={me.id} totalChars={race.text.length} />

      <RaceTyper
        key={race.id}
        playerId={me.id}
        raceId={race.id}
        text={race.text}
        startAt={race.startAt}
        active={racing && !iFinished}
        onProgress={(p) => client.reportProgress(p)}
      />

      {snapshot.error && (
        <p role="alert" className="rc-alert">
          {snapshot.error}
        </p>
      )}

      <div className="rc-actions rc-arena-foot">
        <button type="button" className="tg-btn tg-btn-secondary" onClick={onLeave}>
          Leave race
        </button>
        {racing && !iFinished && (
          <span className="rc-small">Leaving after GO counts as a loss and lowers your rating.</span>
        )}
      </div>
    </section>
  );
}
