"use client";

import { useCallback, useEffect, useState } from "react";
import { GameShell } from "./game-shell";
import { randomWords } from "@/lib/typing/text-library";
import { recordGameResult, getGameStat } from "@/lib/storage/game-stats";

type Phase = "show" | "recall";

export function MemoryMatrix({ level = 1 }: { level?: number }) {
  const [round, setRound] = useState(1);
  const [sequence, setSequence] = useState<string[]>(() => randomWords(3).split(" "));
  const [phase, setPhase] = useState<Phase>("show");
  const [input, setInput] = useState("");
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [best, setBest] = useState(() => getGameStat("memory-matrix").bestScore);

  // Reveal -> recall transition: the setState lives inside the setTimeout
  // callback, not the effect body itself, so this is set-state-in-effect
  // safe.
  useEffect(() => {
    if (phase !== "show") return;
    const id = setTimeout(() => setPhase("recall"), 1200 + sequence.length * 700);
    return () => clearTimeout(id);
  }, [phase, sequence]);

  const endGame = useCallback((finalScore: number) => {
    setGameOver(true);
    setBest(recordGameResult("memory-matrix", finalScore, level).bestScore);
  }, [level]);

  function handleSubmit() {
    const guess = input.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const correct = guess.length === sequence.length && guess.every((w, i) => w === sequence[i]);
    if (correct) {
      const nextScore = score + sequence.length;
      const nextRound = round + 1;
      setScore(nextScore);
      setRound(nextRound);
      setSequence(randomWords(2 + nextRound).split(" "));
      setInput("");
      setPhase("show");
    } else {
      endGame(score);
    }
  }

  function restart() {
    setRound(1);
    setSequence(randomWords(3).split(" "));
    setPhase("show");
    setInput("");
    setScore(0);
    setGameOver(false);
  }

  return (
    <GameShell
      title="Memory Matrix"
      stats={[
        { label: "Round", value: round },
        { label: "Score", value: score },
        { label: "Best", value: best },
      ]}
      gameOver={gameOver}
      finalScore={score}
      bestScore={best}
      onRestart={restart}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 260, gap: 18 }}>
        {phase === "show" ? (
          <>
            <p className="sub">Memorize this sequence:</p>
            <div className="mono" style={{ fontSize: 28, fontWeight: 900, textAlign: "center" }}>{sequence.join("  ")}</div>
          </>
        ) : (
          <>
            <p className="sub">Type the sequence back, in order, space-separated:</p>
            <input
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSubmit();
              }}
              disabled={gameOver}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              style={{ fontSize: 18, padding: "10px 16px", borderRadius: 12, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--text)", textAlign: "center", width: 340 }}
            />
            <button className="btn btn-primary" onClick={handleSubmit}>Submit</button>
          </>
        )}
      </div>
    </GameShell>
  );
}
