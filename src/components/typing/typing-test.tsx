"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { randomPassage, randomWords } from "@/lib/typing/text-library";
import { buildCharStates, computeLiveMetrics } from "@/lib/typing/metrics";
import { persistResult } from "@/lib/typing/save-result";
import { getSettings } from "@/lib/storage/settings";
import type { TestMode, TestResult } from "@/lib/types";
import { ResultCard } from "./result-card";

const DURATIONS_SECONDS = [30, 60, 120, 180, 300, 600];
const WORD_COUNTS = [25, 50, 100];
const EXTEND_THRESHOLD = 200; // characters remaining before we append more text
const TICK_MS = 200;

type SaveStatus = "idle" | "saving" | "saved";
type TestVariant = "standard" | "benchmark" | "custom";

interface TypingTestProps {
  /** "standard" (default) shows the duration/word-mode picker. "benchmark"
   * locks a fixed 2-minute timed test. "custom" plays a fixed passage
   * (customText) start-to-finish instead of a random/extending one. */
  variant?: TestVariant;
  /** Required when variant="custom" — the exact text to type. */
  customText?: string;
  /** Small label shown above a benchmark/custom run, e.g. a custom test's title. */
  customLabel?: string;
  heading?: string;
  subheading?: string;
  /** Fires once a run finishes and the result is computed (before the async
   * localStorage save resolves), so callers can react immediately — e.g. a
   * custom test page bumping its own play count. */
  onComplete?: (result: TestResult) => void;
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${seconds / 60}m`;
}

export function TypingTest({
  variant = "standard",
  customText,
  customLabel,
  heading = "Take a Typing Test",
  subheading = "Choose a duration or switch to Word Mode, then just start typing — the timer starts on your first keystroke.",
  onComplete,
}: TypingTestProps = {}) {
  const [mode, setMode] = useState<TestMode>("text");
  const [duration, setDuration] = useState(variant === "benchmark" ? 120 : 60);
  const [wordCount, setWordCount] = useState(25);
  const [targetText, setTargetText] = useState<string>(() =>
    variant === "custom" && customText ? customText : randomPassage()
  );
  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  // Read once per mount (lazy initializer, same pattern as the theme
  // provider) rather than subscribing — the Settings page is a different
  // route, so a full navigation already picks up any change.
  const [settings] = useState(() => getSettings());

  const inputRef = useRef<HTMLInputElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);

  // A fixed-duration timed run only applies to standard/benchmark "text"
  // mode — a custom passage always ends when the text is fully typed,
  // regardless of how long that takes.
  const isTimedByDuration = mode === "text" && variant !== "custom";
  const completesOnLength = mode === "words" || variant === "custom";

  // Refs mirror the latest state so the interval callback (set up once per
  // test run) and `finish()` always see current values without needing to
  // be recreated on every keystroke. Synced via effects (not during render)
  // since mutating a ref while rendering isn't allowed.
  const typedRef = useRef(typed);
  useEffect(() => {
    typedRef.current = typed;
  }, [typed]);
  const targetRef = useRef(targetText);
  useEffect(() => {
    targetRef.current = targetText;
  }, [targetText]);

  const resetTest = useCallback(
    (overrides?: { mode?: TestMode; duration?: number; wordCount?: number }) => {
      const nextMode = overrides?.mode ?? mode;
      const nextWordCount = overrides?.wordCount ?? wordCount;
      if (overrides?.mode) setMode(overrides.mode);
      if (overrides?.duration) setDuration(overrides.duration);
      if (overrides?.wordCount) setWordCount(overrides.wordCount);

      if (variant === "custom") {
        setTargetText(customText ?? randomPassage());
      } else if (variant === "benchmark") {
        setDuration(120);
        setTargetText(randomPassage());
      } else {
        setTargetText(nextMode === "words" ? randomWords(nextWordCount) : randomPassage());
      }
      setTyped("");
      setStartedAt(null);
      setNowMs(null);
      setFinished(false);
      setResult(null);
      setSaveStatus("idle");
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [mode, wordCount, variant, customText]
  );

  const finish = useCallback(
    (overrides?: { typed?: string; target?: string; elapsedMs?: number }) => {
      setFinished(true);
      const finalTyped = overrides?.typed ?? typedRef.current;
      const finalTarget = overrides?.target ?? targetRef.current;
      const finalElapsed =
        overrides?.elapsedMs ?? (startedAt ? Date.now() - startedAt : 0);
      const finalChars = buildCharStates(finalTarget, finalTyped);
      const metrics = computeLiveMetrics(finalChars, Math.max(finalElapsed, 1));
      const r: TestResult = {
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        netWpm: metrics.netWpm,
        durationSeconds:
          mode === "text" && variant !== "custom"
            ? duration
            : Math.max(1, Math.round(finalElapsed / 1000)),
        mode,
        errorMap: metrics.errorsByChar,
        isBenchmark: variant === "benchmark",
      };
      setResult(r);
      onComplete?.(r);
      setSaveStatus("saving");
      persistResult(r).then(() => {
        setSaveStatus("saved");
      });
    },
    [duration, mode, startedAt, variant, onComplete]
  );

  // Single timer loop for the whole run: ticks the live display every
  // 200ms and, in a fixed-duration run, ends the test when time runs out.
  // setState calls happen inside the interval callback (an external-timer
  // event), not synchronously in the effect body, so this only re-renders
  // on each real tick rather than cascading.
  useEffect(() => {
    if (!startedAt || finished) return;
    const id = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setNowMs(Date.now());
      if (mode === "text" && variant !== "custom") {
        const remaining = Math.max(0, duration - Math.floor(elapsed / 1000));
        if (remaining <= 0) finish({ elapsedMs: elapsed });
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [startedAt, finished, mode, duration, finish, variant]);

  useEffect(() => {
    caretRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [typed]);

  const chars = useMemo(
    () => buildCharStates(targetText, typed),
    [targetText, typed]
  );

  const elapsedMs = startedAt && nowMs ? nowMs - startedAt : 0;
  const remainingSeconds = isTimedByDuration
    ? Math.max(0, duration - Math.floor(elapsedMs / 1000))
    : null;
  const live = useMemo(
    () => computeLiveMetrics(chars, Math.max(elapsedMs, 1)),
    [chars, elapsedMs]
  );

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (finished) return;
    const value = e.target.value;
    const startingNow = !startedAt && value.length > 0;
    if (startingNow) setStartedAt(Date.now());

    // Keep a long stream of text ahead of the typist in fixed-duration mode
    // so fast typists never run out mid-test ("continuous paragraph"
    // behavior). A custom/fixed passage never extends — it just ends.
    let target = targetText;
    if (isTimedByDuration && target.length - value.length < EXTEND_THRESHOLD) {
      target = `${target} ${randomPassage()}`;
      setTargetText(target);
    }

    if (value.length > target.length) return; // ignore overflow typing
    setTyped(value);

    if (completesOnLength && value.length >= target.length) {
      const elapsed = (startingNow ? 0 : startedAt ? Date.now() - startedAt : 0) || 1;
      finish({ typed: value, target, elapsedMs: elapsed });
    }
  }

  const progressLabel = isTimedByDuration
    ? `${remainingSeconds ?? duration}s left`
    : variant === "custom"
      ? `${Math.min(typed.length, targetText.length)}/${targetText.length} chars`
      : `${typed.trim().split(/\s+/).filter(Boolean).length}/${wordCount} words`;

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <div className="pageHead" style={{ marginBottom: 18 }}>
        <span className="eyebrow">
          {variant === "benchmark" ? "BENCHMARK" : variant === "custom" ? "CUSTOM TEST" : "TYPING TEST"}
        </span>
        <h1 style={{ margin: "10px 0 6px" }}>{heading}</h1>
        <p className="sub">{subheading}</p>
      </div>

      {!startedAt && !finished && variant === "standard" && (
        <div
          className="card"
          style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}
        >
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button
              className={mode === "text" ? "btn btn-primary" : "btn"}
              onClick={() => resetTest({ mode: "text" })}
            >
              Timed Text
            </button>
            <button
              className={mode === "words" ? "btn btn-primary" : "btn"}
              onClick={() => resetTest({ mode: "words" })}
            >
              Word Mode
            </button>
          </div>
          <div style={{ width: 1, background: "var(--line)" }} />
          {mode === "text" ? (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {DURATIONS_SECONDS.map((s) => (
                <button
                  key={s}
                  className={duration === s ? "btn btn-primary" : "btn"}
                  onClick={() => resetTest({ duration: s })}
                >
                  {formatDuration(s)}
                </button>
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {WORD_COUNTS.map((w) => (
                <button
                  key={w}
                  className={wordCount === w ? "btn btn-primary" : "btn"}
                  onClick={() => resetTest({ wordCount: w })}
                >
                  {w} words
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {!startedAt && !finished && variant !== "standard" && customLabel && (
        <div className="card" style={{ marginBottom: 16 }}>
          <span className="pill">{variant === "benchmark" ? "⏱️ Fixed 2:00" : "📄 Fixed passage"}</span>
          <p className="sub" style={{ margin: "8px 0 0" }}>{customLabel}</p>
        </div>
      )}

      {result ? (
        <ResultCard result={result} saveStatus={saveStatus} onRestart={() => resetTest()} />
      ) : (
        <div className="card">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 10,
              marginBottom: 16,
            }}
          >
            <LiveStat label="WPM" value={live.wpm} />
            <LiveStat label="Accuracy" value={`${live.accuracy}%`} />
            <LiveStat label="Net WPM" value={live.netWpm} />
            <LiveStat label={isTimedByDuration ? "Time Left" : "Progress"} value={progressLabel} />
          </div>

          <div
            onClick={() => inputRef.current?.focus()}
            style={{
              position: "relative",
              height: 220,
              overflowY: "auto",
              border: "1px solid var(--line)",
              borderRadius: 16,
              padding: 20,
              fontSize: settings.typingFontSize,
              lineHeight: 1.7,
              cursor: "text",
              background: "var(--bg)",
            }}
          >
            {chars.map((c, i) => (
              <span
                key={i}
                ref={i === typed.length ? caretRef : undefined}
                style={{
                  color:
                    c.status === "correct"
                      ? "var(--good)"
                      : c.status === "incorrect"
                        ? "var(--bad)"
                        : "var(--muted)",
                  background: i === typed.length ? "var(--soft)" : "transparent",
                  borderBottom: c.status === "incorrect" ? "2px solid var(--bad)" : "none",
                }}
              >
                {c.expected}
              </span>
            ))}
            <input
              ref={inputRef}
              value={typed}
              onChange={handleChange}
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Type the text shown above"
              style={{
                position: "absolute",
                inset: 0,
                opacity: 0,
                border: "none",
                outline: "none",
                cursor: "text",
              }}
            />
          </div>
          {!startedAt && settings.typingHints && (
            <p className="sub" style={{ marginTop: 10, fontSize: 13 }}>
              Click the box above and start typing to begin.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function LiveStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div
      style={{
        background: "var(--soft)",
        borderRadius: 12,
        padding: "10px 8px",
        textAlign: "center",
      }}
    >
      <div style={{ fontSize: 20, fontWeight: 900 }}>{value}</div>
      <div className="sub" style={{ fontSize: 10, fontWeight: 800 }}>
        {label.toUpperCase()}
      </div>
    </div>
  );
}
