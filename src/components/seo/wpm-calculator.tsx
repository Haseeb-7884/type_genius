"use client";
import "./seo.css";

import { useMemo, useState } from "react";

type Unit = "characters" | "words";

function toNumber(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

function fmt(n: number, digits = 1): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(digits);
}

/**
 * WPM calculator for people who already have a count and a time (an exam, a
 * transcription job, another site's result). Same formulas the typing test
 * uses: one word = 5 characters, gross = all typed characters, net = minus
 * the wrong ones, accuracy = correct / typed.
 */
export function WpmCalculator() {
  const [unit, setUnit] = useState<Unit>("words");
  const [amount, setAmount] = useState("");
  const [minutes, setMinutes] = useState("1");
  const [seconds, setSeconds] = useState("0");
  const [mistakes, setMistakes] = useState("0");

  const result = useMemo(() => {
    const count = toNumber(amount);
    const mins = toNumber(minutes || "0");
    const secs = toNumber(seconds || "0");
    const wrong = toNumber(mistakes || "0");
    if (amount.trim() === "") return { kind: "empty" as const };
    if ([count, mins, secs, wrong].some(Number.isNaN)) return { kind: "invalid" as const };
    const totalMinutes = mins + secs / 60;
    if (count <= 0 || totalMinutes <= 0) return { kind: "invalid" as const };

    const chars = unit === "words" ? count * 5 : count;
    // Mistakes are counted in the same unit as the amount typed.
    const wrongChars = Math.min(chars, unit === "words" ? wrong * 5 : wrong);
    const gross = chars / 5 / totalMinutes;
    const net = Math.max(0, (chars - wrongChars) / 5 / totalMinutes);
    const accuracy = chars > 0 ? ((chars - wrongChars) / chars) * 100 : 0;
    return { kind: "ok" as const, gross, net, accuracy, cpm: chars / totalMinutes };
  }, [amount, minutes, seconds, mistakes, unit]);

  return (
    <div className="sx-calc">
      <div className="sx-field">
        <span className="sx-label" id="wpm-unit-label">
          I counted my typing in
        </span>
        <div className="sx-seg" role="group" aria-labelledby="wpm-unit-label">
          <button type="button" aria-pressed={unit === "words"} onClick={() => setUnit("words")}>
            Words
          </button>
          <button type="button" aria-pressed={unit === "characters"} onClick={() => setUnit("characters")}>
            Characters
          </button>
        </div>
      </div>

      <div className="sx-calc-grid">
        <div className="sx-field">
          <label className="sx-label" htmlFor="wpm-amount">
            {unit === "words" ? "Words typed" : "Characters typed (with spaces)"}
          </label>
          <input
            id="wpm-amount"
            className="sx-input"
            inputMode="numeric"
            autoComplete="off"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={unit === "words" ? "e.g. 240" : "e.g. 1200"}
          />
        </div>
        <div className="sx-field">
          <label className="sx-label" htmlFor="wpm-minutes">
            Minutes
          </label>
          <input
            id="wpm-minutes"
            className="sx-input"
            inputMode="numeric"
            autoComplete="off"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </div>
        <div className="sx-field">
          <label className="sx-label" htmlFor="wpm-seconds">
            Seconds
          </label>
          <input
            id="wpm-seconds"
            className="sx-input"
            inputMode="numeric"
            autoComplete="off"
            value={seconds}
            onChange={(e) => setSeconds(e.target.value)}
          />
        </div>
        <div className="sx-field">
          <label className="sx-label" htmlFor="wpm-mistakes">
            {unit === "words" ? "Wrong words" : "Wrong characters"}
          </label>
          <input
            id="wpm-mistakes"
            className="sx-input"
            inputMode="numeric"
            autoComplete="off"
            value={mistakes}
            onChange={(e) => setMistakes(e.target.value)}
          />
        </div>
      </div>

      <div aria-live="polite">
        {result.kind === "invalid" && (
          <p className="sx-error">Enter whole numbers: an amount above 0 and a time above 0.</p>
        )}
        {result.kind === "empty" && <p className="sx-lead" style={{ margin: 0 }}>Enter what you typed and how long it took.</p>}
        {result.kind === "ok" && (
          <div className="sx-results">
            <div className="sx-stat">
              <b>{fmt(result.net)}</b>
              <span>Net WPM</span>
            </div>
            <div className="sx-stat">
              <b>{fmt(result.gross)}</b>
              <span>Gross WPM</span>
            </div>
            <div className="sx-stat">
              <b>{fmt(result.accuracy)}%</b>
              <span>Accuracy</span>
            </div>
            <div className="sx-stat">
              <b>{fmt(result.cpm, 0)}</b>
              <span>Characters per minute</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
