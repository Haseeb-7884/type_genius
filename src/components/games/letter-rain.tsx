"use client";

import { useCallback, useRef, useState } from "react";
import { GameShell } from "./game-shell";
import { useGameLoop } from "@/lib/games/use-game-loop";
import { recordGameResult, getGameStat } from "@/lib/storage/game-stats";

interface Drop {
  id: number;
  char: string;
  y: number;
}

const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");
const SPAWN_MS = 900;
const SPEED_PER_TICK = 1.6;
const START_LIVES = 3;

export function LetterRain({ level = 1 }: { level?: number }) {
  const dropsRef = useRef<Drop[]>([]);
  const livesRef = useRef(START_LIVES);
  const scoreRef = useRef(0);
  const nextIdRef = useRef(0);
  const lastSpawnRef = useRef(0);

  const [drops, setDrops] = useState<Drop[]>([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(START_LIVES);
  const [running, setRunning] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [best, setBest] = useState(() => getGameStat("letter-rain").bestScore);
  const [input, setInput] = useState("");

  const endGame = useCallback(() => {
    setRunning(false);
    setGameOver(true);
    setBest(recordGameResult("letter-rain", scoreRef.current, level).bestScore);
  }, [level]);

  useGameLoop({
    running,
    intervalMs: 60,
    onTick: (elapsed) => {
      if (elapsed - lastSpawnRef.current > SPAWN_MS) {
        lastSpawnRef.current = elapsed;
        nextIdRef.current += 1;
        const char = LETTERS[Math.floor(Math.random() * LETTERS.length)];
        dropsRef.current = [...dropsRef.current, { id: nextIdRef.current, char, y: 0 }];
      }
      let missed = 0;
      dropsRef.current = dropsRef.current
        .map((d) => ({ ...d, y: d.y + SPEED_PER_TICK }))
        .filter((d) => {
          if (d.y >= 100) {
            missed++;
            return false;
          }
          return true;
        });
      if (missed > 0) livesRef.current = Math.max(0, livesRef.current - missed);
      setDrops(dropsRef.current);
      setLives(livesRef.current);
      if (livesRef.current <= 0) endGame();
    },
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    if (!value) {
      setInput("");
      return;
    }
    const char = value[value.length - 1].toLowerCase();
    const idx = dropsRef.current.findIndex((d) => d.char === char);
    if (idx >= 0) {
      dropsRef.current = dropsRef.current.filter((_, i) => i !== idx);
      scoreRef.current += 10;
      setScore(scoreRef.current);
      setDrops(dropsRef.current);
    }
    setInput("");
  }

  function restart() {
    dropsRef.current = [];
    livesRef.current = START_LIVES;
    scoreRef.current = 0;
    lastSpawnRef.current = 0;
    setDrops([]);
    setLives(START_LIVES);
    setScore(0);
    setInput("");
    setGameOver(false);
    setRunning(true);
  }

  return (
    <GameShell
      title="Letter Rain"
      stats={[
        { label: "Score", value: score },
        { label: "Lives", value: "❤️".repeat(lives) || "0" },
        { label: "Best", value: best },
      ]}
      gameOver={gameOver}
      finalScore={score}
      bestScore={best}
      onRestart={restart}
    >
      <div
        onClick={() => document.getElementById("letter-rain-input")?.focus()}
        style={{ position: "relative", height: 280, overflow: "hidden", borderRadius: 12, background: "var(--bg)", border: "1px solid var(--line)", cursor: "text" }}
      >
        {drops.map((d) => (
          <span
            key={d.id}
            className="mono"
            style={{
              position: "absolute",
              left: `${8 + ((d.id * 37) % 84)}%`,
              top: `${d.y}%`,
              fontSize: 24,
              fontWeight: 900,
              color: "var(--brand-text)",
            }}
          >
            {d.char}
          </span>
        ))}
        <input
          id="letter-rain-input"
          autoFocus
          value={input}
          onChange={handleChange}
          disabled={gameOver}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          style={{ position: "absolute", inset: 0, opacity: 0, cursor: "text" }}
        />
      </div>
      <p className="sub" style={{ fontSize: 12, marginTop: 8 }}>Type the falling letters before they hit the bottom.</p>
    </GameShell>
  );
}
