"use client";

import { useCallback, useState } from "react";
import { GameShell } from "./game-shell";
import { useGameLoop } from "@/lib/games/use-game-loop";
import { randomWords } from "@/lib/typing/text-library";
import { recordGameResult, getGameStat } from "@/lib/storage/game-stats";

const DURATION_MS = 60000;

export function WordRush({ level = 1 }: { level?: number }) {
  const [target, setTarget] = useState(() => randomWords(1).trim());
  const [typed, setTyped] = useState("");
  const [score, setScore] = useState(0);
  const [remainingMs, setRemainingMs] = useState(DURATION_MS);
  const [running, setRunning] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [best, setBest] = useState(() => getGameStat("word-rush").bestScore);

  const endGame = useCallback((finalScore: number) => {
    setRunning(false);
    setGameOver(true);
    setBest(recordGameResult("word-rush", finalScore, level).bestScore);
  }, [level]);

  useGameLoop({
    running,
    onTick: (elapsed) => {
      const remaining = Math.max(0, DURATION_MS - elapsed);
      setRemainingMs(remaining);
      if (remaining <= 0) endGame(score);
    },
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    setTyped(value);
    if (value.trim() === target) {
      setScore((s) => s + target.length);
      setTarget(randomWords(1).trim());
      setTyped("");
    }
  }

  function restart() {
    setScore(0);
    setRemainingMs(DURATION_MS);
    setTyped("");
    setTarget(randomWords(1).trim());
    setGameOver(false);
    setRunning(true);
  }

  return (
    <GameShell
      title="Word Rush"
      stats={[
        { label: "Score", value: score },
        { label: "Time", value: `${Math.ceil(remainingMs / 1000)}s` },
        { label: "Best", value: best },
      ]}
      gameOver={gameOver}
      finalScore={score}
      bestScore={best}
      onRestart={restart}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 260, gap: 16 }}>
        <div className="mono" style={{ fontSize: 40, fontWeight: 900 }}>{target}</div>
        <input
          autoFocus
          value={typed}
          onChange={handleChange}
          disabled={gameOver}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          style={{ fontSize: 22, padding: "10px 16px", borderRadius: 12, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--text)", textAlign: "center", width: 260 }}
        />
        <p className="sub" style={{ fontSize: 12 }}>Type each word and press nothing — it advances the instant it matches.</p>
      </div>
    </GameShell>
  );
}
