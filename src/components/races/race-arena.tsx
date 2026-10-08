"use client";

import { useEffect, useMemo, useState } from "react";
import { computeStandings } from "@/lib/races/engine";
import type { RaceClient } from "@/lib/races/client";
import type { RaceSnapshot } from "@/lib/races/types";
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
    <div
      role="timer"
      aria-live="assertive"
      style={{ textAlign: "center", padding: "6px 0 14px" }}
    >
      <div className="sub" style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.06em" }}>
        RACE STARTS IN
      </div>
      <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1, color: "var(--brand)" }}>{seconds}</div>
      <div className="sub" style={{ fontSize: 13 }}>
        Get your hands on the home row — typing unlocks at GO.
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div style={{ background: "var(--soft)", borderRadius: 12, padding: "10px 8px", textAlign: "center" }}>
      <div style={{ fontSize: 20, fontWeight: 900 }}>{value}</div>
      <div className="sub" style={{ fontSize: 10, fontWeight: 800 }}>
        {label.toUpperCase()}
      </div>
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
    <div className="card">
      {!racing && <Countdown startAt={race.startAt} />}
      {racing && !iFinished && (
        <div style={{ textAlign: "center", fontWeight: 900, fontSize: 22, color: "var(--good)", paddingBottom: 12 }}>GO!</div>
      )}
      {iFinished && (
        <div style={{ textAlign: "center", paddingBottom: 12 }}>
          <div style={{ fontWeight: 900, fontSize: 22 }}>
            You finished {ordinal(myPlace)} — {((mine.finishMs ?? 0) / 1000).toFixed(1)}s
          </div>
          <div className="sub" style={{ fontSize: 13 }}>
            Waiting for the other racers to finish…
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 18 }}>
        <Stat label="WPM" value={mine?.wpm ?? 0} />
        <Stat label="Accuracy" value={`${mine?.accuracy ?? 100}%`} />
        <Stat label="Place" value={ordinal(myPlace)} />
        <Stat label="Progress" value={`${Math.round(((mine?.pos ?? 0) / race.text.length) * 100)}%`} />
      </div>

      <div style={{ marginBottom: 18 }}>
        <RaceTrack players={race.players} progress={progress} left={left} meId={me.id} totalChars={race.text.length} />
      </div>

      <RaceTyper
        key={race.id}
        playerId={me.id}
        text={race.text}
        startAt={race.startAt}
        active={racing && !iFinished}
        onProgress={(p) => client.reportProgress(p)}
      />

      {snapshot.error && (
        <p role="alert" style={{ color: "var(--bad)", fontSize: 13, margin: "12px 0 0" }}>
          {snapshot.error}
        </p>
      )}

      <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button className="btn" onClick={onLeave}>
          Leave race
        </button>
        {racing && !iFinished && (
          <span className="sub" style={{ fontSize: 12 }}>
            Leaving after GO counts as a loss and lowers your rating.
          </span>
        )}
      </div>
    </div>
  );
}
