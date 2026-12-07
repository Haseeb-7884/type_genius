"use client";

import { useEffect, useRef, useState } from "react";
import { buildCharStates } from "@/lib/typing/metrics";
import { getSettings } from "@/lib/storage/settings";
import { applyInput, EMPTY_TYPER, typerProgress } from "@/lib/races/typer";
import { raceRecorder } from "@/lib/anticheat/race-proof";
import { DEFAULT_RACE_CONFIG, type RaceProgress } from "@/lib/races/types";

interface RaceTyperProps {
  playerId: string;
  /** Keystroke timings are logged under this race id (lib/anticheat/race-proof.ts). */
  raceId: string;
  text: string;
  /** Local epoch ms of the go signal — WPM is measured from here, not the first keystroke. */
  startAt: number;
  /** True only between "go" and this racer's own finish. */
  active: boolean;
  onProgress: (progress: RaceProgress) => void;
}

/**
 * The race's typing surface. Rendered fresh for every race (the parent keys
 * it by race id). The rules differ from the plain typing test on purpose —
 * see lib/races/typer.ts: only the correct prefix counts as progress, and
 * the input stops a few characters past a mistake.
 */
export function RaceTyper({ playerId, raceId, text, startAt, active, onProgress }: RaceTyperProps) {
  const [typer, setTyper] = useState(EMPTY_TYPER);
  const [fontSize] = useState(() => getSettings().typingFontSize);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (active) inputRef.current?.focus();
  }, [active]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!active) return;
    const now = Date.now();
    const next = applyInput(text, typer, e.target.value, now, DEFAULT_RACE_CONFIG);
    // Log what the race actually accepted (not the raw input), timed from the go signal.
    raceRecorder(raceId).record(next.typed, text, now, startAt);
    setTyper(next);
    onProgress(typerProgress(playerId, text, next, startAt, now));
  }

  const chars = buildCharStates(text, typer.typed);

  return (
    <div className="rc-typer-wrap">
      <div className={`rc-typer${active ? " is-active" : ""}`} onClick={() => inputRef.current?.focus()} style={{ fontSize: `clamp(16px, ${fontSize}px, 5.2vw)` }}>
        {chars.map((c, i) => (
          <span
            key={i}
            className={`rc-ch${
              c.status === "correct" ? " is-ok" : c.status === "incorrect" ? " is-bad" : ""
            }${i === typer.typed.length && active ? " is-cur" : ""}`}
          >
            {c.expected}
          </span>
        ))}
        <input
          ref={inputRef}
          className="rc-typer-input"
          value={typer.typed}
          onChange={handleChange}
          onPaste={(e) => e.preventDefault()}
          onDrop={(e) => e.preventDefault()}
          disabled={!active}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Type the race text"
        />
      </div>
    </div>
  );
}
