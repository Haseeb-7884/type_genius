"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { TypingTest } from "@/components/typing/typing-test";
import { analyze, hasTargets, READY_ATTEMPTS, type Analysis, type Weakness } from "@/lib/drills/analyze";
import { buildDrill, type Drill, type DrillMode } from "@/lib/drills/generate";
import {
  getDrillStatsSnapshot,
  getServerDrillStatsSnapshot,
  loadDrillStats,
  resetDrillStats,
  subscribeDrillStats,
} from "@/lib/drills/store";
import { useUser } from "@/lib/supabase/use-user";
import { useIsClient } from "@/lib/use-is-client";

const MODES: { key: DrillMode; label: string; hint: string; table?: "keys" | "pairs" | "words" }[] = [
  { key: "mix", label: "All-round", hint: "Weak keys, letter pairs and words together" },
  { key: "keys", label: "Weak keys", hint: "Everyday words full of the keys you miss", table: "keys" },
  { key: "pairs", label: "Letter pairs", hint: "Words with the pairs that trip you up", table: "pairs" },
  { key: "words", label: "Weak words", hint: "Your trickiest words, repeated", table: "words" },
];

const LENGTHS = [
  { words: 20, label: "Short" },
  { words: 36, label: "Normal" },
  { words: 60, label: "Long" },
];

const CAUSE_TEXT: Record<Weakness["cause"], string> = {
  accuracy: "Accuracy",
  speed: "Speed",
  both: "Accuracy + speed",
};

interface Run {
  drill: Drill;
  /** Changes for every drill, so the typing test starts fresh. */
  id: number;
  finished: boolean;
}

export function SmartPracticeClient() {
  const isClient = useIsClient();
  const { user } = useUser();
  const stats = useSyncExternalStore(subscribeDrillStats, getDrillStatsSnapshot, getServerDrillStatsSnapshot);
  const analysis = useMemo(() => analyze(stats), [stats]);

  const [mode, setMode] = useState<DrillMode>("mix");
  const [length, setLength] = useState(36);
  const [run, setRun] = useState<Run | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Bring in the copy kept on the account (this device's copy is shown straight away).
  const userId = user?.id ?? null;
  useEffect(() => {
    void loadDrillStats();
  }, [userId]);

  const start = useCallback(() => {
    const drill = buildDrill(stats, mode, { words: length, analysis });
    setRun({ drill, id: Date.now(), finished: false });
  }, [stats, mode, length, analysis]);

  const onComplete = useCallback(() => {
    setRun((r) => (r ? { ...r, finished: true } : r));
  }, []);

  async function forget() {
    setResetting(true);
    await resetDrillStats();
    setResetting(false);
    setConfirming(false);
  }

  // ── a drill is running ──
  if (run) {
    const { drill } = run;
    const label = drill.warmup
      ? "Smart Practice · Warm-up"
      : `Smart Practice · ${MODES.find((m) => m.key === drill.mode)?.label ?? "Drill"}`;
    return (
      <div>
        <div className="wrap" style={{ paddingTop: 24, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn" onClick={() => setRun(null)}>
            ← Back to Smart Practice
          </button>
          {run.finished && (
            <button className="btn btn-primary" onClick={start}>
              Next drill →
            </button>
          )}
        </div>
        <TypingTest
          key={run.id}
          variant="custom"
          customText={drill.text}
          customLabel={label}
          heading={drill.warmup ? "Warm-up drill" : "Your drill"}
          subheading={
            drill.warmup
              ? "Common words that cover every letter, so Smart Practice can learn where you slip. Accuracy first."
              : `Built around: ${drill.focus.join(", ")}. Accuracy first — speed follows.`
          }
          onComplete={onComplete}
        />
      </div>
    );
  }

  const progress = Math.min(100, Math.round((analysis.attempts / READY_ATTEMPTS) * 100));
  const nothingWeak = analysis.ready && !(["keys", "pairs", "words"] as const).some((t) => hasTargets(analysis, t));

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">SMART PRACTICE</span>
      <h1 style={{ margin: "10px 0 6px" }}>Smart Practice</h1>
      <p className="sub" style={{ marginBottom: 22, maxWidth: 640 }}>
        TypeGenius learns which keys, letter pairs and words you miss or type slowly — from every typing test, benchmark,
        custom test and practice drill you finish — and builds drills out of exactly those.
      </p>

      {!isClient ? (
        <div className="card" aria-busy="true">
          <p className="sub" style={{ margin: 0 }}>
            Loading your practice profile…
          </p>
        </div>
      ) : (
        <>
          <ProfileCard analysis={analysis} progress={progress} />

          {analysis.ready && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "var(--space-4)",
                marginTop: "var(--space-4)",
              }}
            >
              <WeakList
                title="Weak keys"
                blurb="Missed or slow compared with your own average."
                items={analysis.keys}
                empty="No single key stands out."
              />
              <WeakList
                title="Weak letter pairs"
                blurb="Two letters in a row, e.g. th or er."
                items={analysis.pairs}
                empty="No letter pair stands out yet."
              />
              <WeakList
                title="Weak words"
                blurb="Whole words you stumble on."
                items={analysis.words}
                empty="No word stands out yet."
              />
            </div>
          )}

          {analysis.ready && analysis.probes.length > 0 && (
            <p className="sub" style={{ fontSize: 13, margin: "12px 0 0" }}>
              Not enough data yet on: <span className="mono">{analysis.probes.slice(0, 6).join(" ")}</span>. All-round
              drills slip a few words in with these so Smart Practice can judge them too.
            </p>
          )}

          <section className="card" style={{ marginTop: "var(--space-4)" }}>
            <h2 style={{ margin: "0 0 4px", fontSize: 20 }}>{analysis.ready && !nothingWeak ? "Build a drill" : "Start practising"}</h2>
            {!analysis.ready ? (
              <p className="sub" style={{ margin: "0 0 14px" }}>
                A warm-up uses common words that cover every letter, so Smart Practice can learn how you type. It counts
                towards your profile like any other drill.
              </p>
            ) : nothingWeak ? (
              <p className="sub" style={{ margin: "0 0 14px" }}>
                Nothing stands out right now — a warm-up keeps testing the letters and pairs you have typed least.
              </p>
            ) : (
              <>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "10px 0" }} role="group" aria-label="Drill type">
                  {MODES.map((m) => {
                    const available = !m.table || hasTargets(analysis, m.table);
                    return (
                      <button
                        key={m.key}
                        className={mode === m.key ? "btn btn-primary" : "btn"}
                        disabled={!available}
                        title={available ? m.hint : "Not enough data on this yet"}
                        onClick={() => setMode(m.key)}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
                <p className="sub" style={{ margin: "0 0 12px", fontSize: 13 }}>
                  {MODES.find((m) => m.key === mode)?.hint}
                </p>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "0 0 16px" }} role="group" aria-label="Drill length">
                  {LENGTHS.map((l) => (
                    <button
                      key={l.words}
                      className={length === l.words ? "btn btn-primary" : "btn"}
                      onClick={() => setLength(l.words)}
                    >
                      {l.label} · {l.words} words
                    </button>
                  ))}
                </div>
              </>
            )}
            <button className="btn btn-primary" onClick={start}>
              {analysis.ready && !nothingWeak ? "Start drill" : "Start warm-up drill"}
            </button>
          </section>

          <p className="sub" style={{ fontSize: 13, margin: "16px 0 0" }}>
            Drills are custom texts, so they save to your history but never count towards the leaderboards.{" "}
            {user ? (
              "Your profile is kept on your account, so it follows you to other devices."
            ) : (
              <>
                <Link href="/signup">Create a free account</Link> to keep your profile on every device.
              </>
            )}
          </p>

          {analysis.attempts > 0 && (
            <div style={{ marginTop: 12 }}>
              {confirming ? (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <span className="sub" style={{ fontSize: 13 }}>
                    Forget everything Smart Practice has learned? This clears this device
                    {user ? " and your account" : ""}. Your results and history stay.
                  </span>
                  <button className="btn" onClick={forget} disabled={resetting}>
                    {resetting ? "Clearing…" : "Yes, forget it"}
                  </button>
                  <button className="btn" onClick={() => setConfirming(false)} disabled={resetting}>
                    Cancel
                  </button>
                </div>
              ) : (
                <button className="btn" onClick={() => setConfirming(true)}>
                  Forget my practice data
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ProfileCard({ analysis, progress }: { analysis: Analysis; progress: number }) {
  return (
    <section className="card">
      <h2 style={{ margin: "0 0 10px", fontSize: 20 }}>Your practice profile</h2>
      {analysis.attempts === 0 ? (
        <p className="sub" style={{ margin: 0 }}>
          Nothing learned yet. Finish a typing test or a warm-up drill and your weak spots will show up here.
        </p>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
            <Stat label="Keys counted" value={analysis.attempts.toLocaleString("en-US")} />
            <Stat label="Key accuracy" value={analysis.attempts > 0 ? `${(100 - analysis.baseErrorPct).toFixed(1)}%` : "—"} />
            <Stat label="Letter speed" value={analysis.baseWpm !== null ? `${analysis.baseWpm} WPM` : "—"} />
          </div>
          {!analysis.ready && (
            <>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={READY_ATTEMPTS}
                aria-valuenow={Math.min(analysis.attempts, READY_ATTEMPTS)}
                aria-label="Practice profile progress"
                style={{ height: 8, borderRadius: 999, background: "var(--soft)", overflow: "hidden", marginTop: 14 }}
              >
                <div style={{ height: "100%", width: `${progress}%`, background: "var(--brand)" }} />
              </div>
              <p className="sub" style={{ margin: "8px 0 0", fontSize: 13 }}>
                {READY_ATTEMPTS - analysis.attempts} more keys until Smart Practice can show your weak spots.
              </p>
            </>
          )}
        </>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: "var(--soft)", borderRadius: 12, padding: "10px 8px", textAlign: "center" }}>
      <div style={{ fontSize: 20, fontWeight: 900 }}>{value}</div>
      <div className="sub" style={{ fontSize: 10, fontWeight: 800 }}>
        {label.toUpperCase()}
      </div>
    </div>
  );
}

function WeakList({ title, blurb, items, empty }: { title: string; blurb: string; items: Weakness[]; empty: string }) {
  return (
    <section className="card">
      <h3 style={{ margin: "0 0 4px" }}>{title}</h3>
      <p className="sub" style={{ margin: "0 0 12px", fontSize: 13 }}>
        {blurb}
      </p>
      {items.length === 0 ? (
        <p className="sub" style={{ margin: 0, fontSize: 14 }}>
          {empty}
        </p>
      ) : (
        <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
          {items.slice(0, 6).map((w) => (
            <li
              key={w.id}
              style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "space-between", flexWrap: "wrap" }}
            >
              <span className="mono" style={{ fontWeight: 800, fontSize: 17, minWidth: 56 }}>
                {w.label}
              </span>
              <span className="sub" style={{ fontSize: 13, flex: 1 }}>
                {w.errorPct}% missed{w.wpm !== null ? ` · ${w.wpm} WPM pace` : ""} · {w.attempts}×
              </span>
              <span className="pill">{CAUSE_TEXT[w.cause]}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
