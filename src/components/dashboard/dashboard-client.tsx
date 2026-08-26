"use client";

import { useState } from "react";
import Link from "next/link";
import { getGuestResults } from "@/lib/typing/guest-storage";
import { CERTIFICATE_WPM_THRESHOLD } from "@/lib/types";
import type { TestResult } from "@/lib/types";

const DAILY_CHALLENGE_WORDS = 300;

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function computeStreak(results: TestResult[], today: Date): number {
  const days = new Set(
    results.filter((r) => r.createdAt).map((r) => new Date(r.createdAt!).toDateString())
  );
  let streak = 0;
  const cursor = new Date(today);
  while (days.has(cursor.toDateString())) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// XP formula (documented, not hidden): each result contributes
// round(wpm / 5) + round(accuracy / 10) — a fast, accurate run is worth
// more, but every completed run earns something.
function computeXp(results: TestResult[]): number {
  return results.reduce((sum, r) => sum + Math.round(r.wpm / 5) + Math.round(r.accuracy / 10), 0);
}

function wordsTyped(r: TestResult): number {
  return Math.round(r.wpm * (r.durationSeconds / 60));
}

interface Achievement {
  key: string;
  label: string;
  earned: boolean;
}

function computeAchievements(results: TestResult[], streak: number): Achievement[] {
  const best = results.reduce((m, r) => Math.max(m, r.wpm), 0);
  return [
    { key: "first", label: "First Test", earned: results.length >= 1 },
    { key: "ten", label: "10 Tests Completed", earned: results.length >= 10 },
    { key: "fifty", label: "50 Tests Completed", earned: results.length >= 50 },
    { key: "cert", label: `${CERTIFICATE_WPM_THRESHOLD}+ WPM Club`, earned: best >= CERTIFICATE_WPM_THRESHOLD },
    { key: "speed60", label: "60+ WPM", earned: best >= 60 },
    { key: "streak3", label: "3-Day Streak", earned: streak >= 3 },
    { key: "streak7", label: "7-Day Streak", earned: streak >= 7 },
  ];
}

export function DashboardClient() {
  const [today] = useState(() => new Date());
  const results = getGuestResults();

  if (results.length === 0) {
    return (
      <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
        <span className="eyebrow">DASHBOARD</span>
        <h1 style={{ margin: "10px 0 6px" }}>Your Dashboard</h1>
        <div className="card" style={{ maxWidth: 560, marginTop: 16 }}>
          <h2 style={{ margin: "0 0 6px" }}>Nothing to show yet</h2>
          <p className="sub">Take a typing test and your trend, streak and XP will appear here.</p>
          <div style={{ marginTop: 16 }}>
            <Link className="btn btn-primary" href="/test">Take a Typing Test →</Link>
          </div>
        </div>
      </div>
    );
  }

  const chronological = [...results].reverse();
  const trend = chronological.slice(-20);
  const streak = computeStreak(results, today);
  const xp = computeXp(results);
  const achievements = computeAchievements(results, streak);

  const errorTotals = new Map<string, number>();
  for (const r of results) {
    for (const [ch, count] of Object.entries(r.errorMap ?? {})) {
      errorTotals.set(ch, (errorTotals.get(ch) ?? 0) + count);
    }
  }
  const topErrors = [...errorTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);

  const todayWords = results
    .filter((r) => r.createdAt && isSameDay(new Date(r.createdAt), today))
    .reduce((sum, r) => sum + wordsTyped(r), 0);
  const challengeProgress = Math.min(100, Math.round((todayWords / DAILY_CHALLENGE_WORDS) * 100));

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">DASHBOARD</span>
      <h1 style={{ margin: "10px 0 22px" }}>Your Dashboard</h1>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "var(--space-3)", marginBottom: "var(--space-6)" }}>
        <Stat label="Tests" value={results.length} />
        <Stat label="Streak" value={`${streak}d`} />
        <Stat label="XP" value={xp} />
        <Stat label="Best WPM" value={Math.max(...results.map((r) => r.wpm))} />
      </div>

      <div className="card" style={{ marginBottom: "var(--space-5)" }}>
        <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>WPM Trend</h2>
        <WpmTrendChart results={trend} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "var(--space-5)", marginBottom: "var(--space-5)" }}>
        <div className="card">
          <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>Keyboard Error Heatmap</h2>
          {topErrors.length === 0 ? (
            <p className="sub" style={{ fontSize: 13 }}>No mistakes recorded yet — keep it that way!</p>
          ) : (
            <ErrorHeatmap entries={topErrors} />
          )}
        </div>

        <div className="card">
          <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>Daily Challenge</h2>
          <p className="sub" style={{ fontSize: 13, margin: "0 0 10px" }}>
            Type {DAILY_CHALLENGE_WORDS} words today ({todayWords}/{DAILY_CHALLENGE_WORDS})
          </p>
          <div style={{ height: 10, borderRadius: 999, background: "var(--line)", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${challengeProgress}%`, background: "var(--brand)", transition: "width 0.3s ease" }} />
          </div>
          {challengeProgress >= 100 && <p style={{ color: "var(--good)", fontSize: 13, marginTop: 8 }}>✓ Challenge complete!</p>}
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>Achievements</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
          {achievements.map((a) => (
            <div
              key={a.key}
              className="pill"
              style={{ opacity: a.earned ? 1 : 0.4, justifyContent: "flex-start" }}
            >
              {a.earned ? "🏅" : "🔒"} {a.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card" style={{ textAlign: "center", padding: "var(--space-4) var(--space-3)" }}>
      <div style={{ fontSize: 26, fontWeight: 900, color: "var(--brand)" }}>{value}</div>
      <div className="sub" style={{ fontSize: 11, fontWeight: 700, marginTop: 4 }}>{label.toUpperCase()}</div>
    </div>
  );
}

function WpmTrendChart({ results }: { results: TestResult[] }) {
  if (results.length < 2) {
    return <p className="sub" style={{ fontSize: 13 }}>Take a few more tests to see a trend line.</p>;
  }
  const width = 600;
  const height = 160;
  const padding = 20;
  const values = results.map((r) => r.wpm);
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(max - min, 1);
  const step = (width - padding * 2) / (results.length - 1);

  const points = values.map((v, i) => {
    const x = padding + i * step;
    const y = height - padding - ((v - min) / range) * (height - padding * 2);
    return `${x},${y}`;
  });

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto" }} role="img" aria-label="WPM trend chart">
      {[0, 0.5, 1].map((f) => (
        <line
          key={f}
          x1={padding}
          x2={width - padding}
          y1={padding + f * (height - padding * 2)}
          y2={padding + f * (height - padding * 2)}
          stroke="var(--line)"
          strokeWidth={1}
        />
      ))}
      <polyline points={points.join(" ")} fill="none" stroke="var(--brand)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      <text x={padding} y={14} fontSize={11} fill="var(--muted)">{max} WPM</text>
      <text x={padding} y={height - 6} fontSize={11} fill="var(--muted)">{min} WPM</text>
    </svg>
  );
}

function ErrorHeatmap({ entries }: { entries: [string, number][] }) {
  const max = Math.max(...entries.map(([, count]) => count), 1);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {entries.map(([ch, count]) => (
        <div key={ch} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="mono" style={{ width: 20, fontWeight: 800 }}>{ch === " " ? "⎵" : ch}</span>
          <div style={{ flex: 1, height: 10, borderRadius: 999, background: "var(--line)", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${(count / max) * 100}%`, background: "var(--bad)" }} />
          </div>
          <span className="sub" style={{ fontSize: 12, width: 24, textAlign: "right" }}>{count}</span>
        </div>
      ))}
    </div>
  );
}
