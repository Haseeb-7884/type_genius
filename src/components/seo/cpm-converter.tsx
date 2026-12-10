"use client";
import "./seo.css";

import { useMemo, useState } from "react";

type Unit = "cpm" | "wpm" | "kph";

function toNumber(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

function fmt(n: number, digits = 1): string {
  return Number.isInteger(n) ? n.toLocaleString("en-US") : n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

const UNIT_LABEL: Record<Unit, string> = {
  cpm: "Characters per minute (CPM)",
  wpm: "Words per minute (WPM)",
  kph: "Keystrokes per hour (KPH)",
};

/**
 * Converts between characters per minute, words per minute and keystrokes
 * per hour. One word is 5 characters (spaces and punctuation included) by
 * default, the usual typing-test convention; the box lets you change it.
 */
export function CpmConverter() {
  const [unit, setUnit] = useState<Unit>("cpm");
  const [value, setValue] = useState("");
  const [perWord, setPerWord] = useState("5");

  const result = useMemo(() => {
    if (value.trim() === "") return { kind: "empty" as const };
    const v = toNumber(value);
    const cpw = toNumber(perWord || "0");
    if (Number.isNaN(v) || Number.isNaN(cpw) || v <= 0 || cpw <= 0) return { kind: "invalid" as const };
    const cpm = unit === "cpm" ? v : unit === "wpm" ? v * cpw : v / 60;
    return { kind: "ok" as const, cpm, wpm: cpm / cpw, kph: cpm * 60 };
  }, [value, perWord, unit]);

  return (
    <div className="sx-calc">
      <div className="sx-field">
        <span className="sx-label" id="cpm-unit-label">
          I have
        </span>
        <div className="sx-seg" role="group" aria-labelledby="cpm-unit-label">
          <button type="button" aria-pressed={unit === "cpm"} onClick={() => setUnit("cpm")}>
            CPM
          </button>
          <button type="button" aria-pressed={unit === "wpm"} onClick={() => setUnit("wpm")}>
            WPM
          </button>
          <button type="button" aria-pressed={unit === "kph"} onClick={() => setUnit("kph")}>
            KPH
          </button>
        </div>
      </div>

      <div className="sx-calc-grid">
        <div className="sx-field">
          <label className="sx-label" htmlFor="cpm-value">
            {UNIT_LABEL[unit]}
          </label>
          <input
            id="cpm-value"
            className="sx-input"
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={unit === "cpm" ? "e.g. 300" : unit === "wpm" ? "e.g. 60" : "e.g. 10000"}
          />
        </div>
        <div className="sx-field">
          <label className="sx-label" htmlFor="cpm-per-word">
            Characters per word
          </label>
          <input
            id="cpm-per-word"
            className="sx-input"
            inputMode="decimal"
            autoComplete="off"
            value={perWord}
            onChange={(e) => setPerWord(e.target.value)}
          />
        </div>
      </div>

      <div aria-live="polite">
        {result.kind === "invalid" && <p className="sx-error">Enter numbers above 0.</p>}
        {result.kind === "empty" && (
          <p className="sx-lead" style={{ margin: 0 }}>
            Enter a speed to convert. The standard is 5 characters per word.
          </p>
        )}
        {result.kind === "ok" && (
          <div className="sx-results">
            <div className="sx-stat">
              <b>{fmt(result.wpm)}</b>
              <span>Words per minute</span>
            </div>
            <div className="sx-stat">
              <b>{fmt(result.cpm)}</b>
              <span>Characters per minute</span>
            </div>
            <div className="sx-stat">
              <b>{fmt(result.kph, 0)}</b>
              <span>Keystrokes per hour</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
