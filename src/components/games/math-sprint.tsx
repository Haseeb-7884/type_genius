"use client";

import { useCallback, useRef, useState } from "react";
import { GameShell } from "./game-shell";
import { useGameLoop } from "@/lib/games/use-game-loop";
import { recordGameResult, getGameStat } from "@/lib/storage/game-stats";

const DURATION_MS = 45000;

function makeProblem() {
  const a = Math.floor(Math.random() * 20) + 1;
  const b = Math.floor(Math.random() * 20) + 1;
  const ops = ["+", "-", "×"] as const;
  const op = ops[Math.floor(Math.random() * ops.length)];
  const answer = op === "+" ? a + b : op === "-" ? a - b : a * b;
  return { text: `${a} ${op} ${b}`, answer };
}

export function MathSprint({ level = 1 }: { level?: number }) {
  const [problem, setProblem] = useState(() => makeProblem());
  const [input, setInput] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [remainingMs, setRemainingMs] = useState(DURATION_MS);
  const [running, setRunning] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [best, setBest] = useState(() => getGameStat("math-sprint").bestScore);
  const scoreRef = useRef(0);

  const endGame = useCallback(() => {
    setRunning(false);
    setGameOver(true);
    setBest(recordGameResult("math-sprint", scoreRef.current, level).bestScore);
  }, [level]);

  useGameLoop({
    running,
    onTick: (elapsed) => {
      const remaining = Math.max(0, DURATION_MS - elapsed);
      setRemainingMs(remaining);
      if (remaining <= 0) endGame();
    },
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    setInput(value);
    if (value.trim() === "") return;
    const n = Number(value);
    if (!Number.isNaN(n) && n === problem.answer) {
      const points = 10 + streak * 2;
      scoreRef.current += points;
      setScore(scoreRef.current);
      setStreak((s) => s + 1);
      setProblem(makeProblem());
      setInput("");
    }
  }

  function restart() {
    scoreRef.current = 0;
    setScore(0);
    setStreak(0);
    setRemainingMs(DURATION_MS);
    setProblem(makeProblem());
    setInput("");
    setGameOver(false);
    setRunning(true);
  }

  return (
    <GameShell
      title="Math Sprint"
      stats={[
        { label: "Score", value: score },
        { label: "Streak", value: streak },
        { label: "Time", value: `${Math.ceil(remainingMs / 1000)}s` },
        { label: "Best", value: best },
      ]}
      gameOver={gameOver}
      finalScore={score}
      bestScore={best}
      onRestart={restart}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 260, gap: 16 }}>
        <div className="mono" style={{ fontSize: 44, fontWeight: 900 }}>{problem.text} = ?</div>
        <input
          autoFocus
          type="text"
          inputMode="numeric"
          value={input}
          onChange={handleChange}
          disabled={gameOver}
          autoComplete="off"
          style={{ fontSize: 22, padding: "10px 16px", borderRadius: 12, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--text)", textAlign: "center", width: 160 }}
        />
      </div>
    </GameShell>
  );
}
