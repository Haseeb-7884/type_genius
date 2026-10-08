"use client";

import { useEffect, useRef, useState } from "react";
import { buildCharStates } from "@/lib/typing/metrics";
import { getSettings } from "@/lib/storage/settings";
import { applyInput, EMPTY_TYPER, typerProgress } from "@/lib/races/typer";
import { DEFAULT_RACE_CONFIG, type RaceProgress } from "@/lib/races/types";

interface RaceTyperProps {
  playerId: string;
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
export function RaceTyper({ playerId, text, startAt, active, onProgress }: RaceTyperProps) {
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
    setTyper(next);
    onProgress(typerProgress(playerId, text, next, startAt, now));
  }

  const chars = buildCharStates(text, typer.typed);

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      style={{
        position: "relative",
        border: `1px solid ${active ? "var(--brand)" : "var(--line)"}`,
        borderRadius: 16,
        padding: 20,
        fontSize,
        lineHeight: 1.7,
        cursor: "text",
        background: "var(--bg)",
        minHeight: 140,
        transition: "border-color 0.15s ease",
      }}
    >
      {chars.map((c, i) => (
        <span
          key={i}
          style={{
            color: c.status === "correct" ? "var(--good)" : c.status === "incorrect" ? "var(--bad)" : "var(--muted)",
            background: i === typer.typed.length && active ? "var(--soft)" : "transparent",
            borderBottom: c.status === "incorrect" ? "2px solid var(--bad)" : "none",
          }}
        >
          {c.expected}
        </span>
      ))}
      <input
        ref={inputRef}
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
        style={{ position: "absolute", inset: 0, opacity: 0, border: "none", outline: "none", cursor: "text" }}
      />
    </div>
  );
}
