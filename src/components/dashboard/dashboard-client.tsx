"use client";

import { useState } from "react";
import Link from "next/link";
import { getGuestResults } from "@/lib/typing/guest-storage";
import { useIsClient } from "@/lib/use-is-client";
import { useProfileXp } from "@/lib/supabase/use-profile-xp";
import { getLevelProgress, xpForResults } from "@/lib/xp";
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

/**
 * The dashboard's "Overview" page content — rendered inside
 * app/dashboard/page.tsx, which itself renders inside UserShell
 * (components/dashboard/user-shell.tsx). Uses the same ud-* classes as the
 * rest of the dashboard shell (dashboard.css) rather than the marketing
 * site's .card/.wrap classes, now that this lives inside the app shell
 * instead of the public (site) layout.
 */
const NO_RESULTS: TestResult[] = [];

export function DashboardClient() {
  const [today] = useState(() => new Date());
  // Saved results live in localStorage, which the server can't see: read them
  // only after hydration so the first client render matches the server HTML.
  const isClient = useIsClient();
  const results = isClient ? getGuestResults() : NO_RESULTS;

  // Account-wide XP & Level System: a signed-in user's profiles.xp/
  // streak_count (written by the central XP service in lib/supabase/sync.ts)
  // reflect every device's history, so they take priority over this
  // device's local-only results the moment they're loaded. Guests — and a
  // signed-in user before their profile has loaded — fall back to the
  // locally-derived numbers, same as before.
  const { profile } = useProfileXp();
  const guestXp = xpForResults(results);
  const guestStreak = computeStreak(results, today);
  const displayXp = profile ? profile.xp : guestXp;
  const displayStreak = profile ? profile.streakCount : guestStreak;
  const levelProgress = getLevelProgress(displayXp);

  const levelCard = (
    <div className="ud-panel ud-level-card">
      <div className="ud-level-badge" aria-hidden>
        {levelProgress.level}
      </div>
      <div className="ud-level-info">
        <div className="ud-level-row">
          <div className="ud-level-title">
            Level {levelProgress.level} · {levelProgress.title}
          </div>
          <div className="ud-level-meta">
            {levelProgress.isMaxLevel
              ? `${levelProgress.xp} XP · Max level`
              : `${levelProgress.xpIntoLevel}/${levelProgress.xpForNextLevel} XP to Level ${levelProgress.level + 1}`}
          </div>
        </div>
        <div className="ud-progress">
          <div className="ud-progress-bar" style={{ width: `${levelProgress.progressPercent}%` }} />
        </div>
      </div>
    </div>
  );

  if (results.length === 0) {
    return (
      <div>
        <div className="ud-page-header">
          <h1 className="ud-page-title">Your Dashboard</h1>
          <p className="ud-page-sub">WPM trend, keyboard error heatmap, streaks, XP, achievements and a daily challenge.</p>
        </div>
        {profile && levelCard}
        <div className="ud-panel">
          <div className="ud-panel-body">
            <h2 style={{ margin: "0 0 6px", fontSize: 16 }}>Nothing to show yet</h2>
            <p className="sub" style={{ margin: "0 0 16px" }}>Take a typing test and your trend, streak and XP will appear here.</p>
            <Link className="btn btn-primary" href="/dashboard/test">Take a Typing Test →</Link>
          </div>
        </div>
      </div>
    );
  }

  const chronological = [...results].reverse();
  const trend = chronological.slice(-20);
  const achievements = computeAchievements(results, displayStreak);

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
    <div>
      <div className="ud-page-header">
        <h1 className="ud-page-title">Your Dashboard</h1>
        <p className="ud-page-sub">WPM trend, keyboard error heatmap, streaks, XP, achievements and a daily challenge.</p>
      </div>

      {levelCard}

      <div className="ud-stat-grid">
        <Stat label="Tests" value={results.length} />
        <Stat label="Streak" value={`${displayStreak}d`} />
        <Stat label="XP" value={displayXp} />
        <Stat label="Best WPM" value={Math.max(...results.map((r) => r.wpm))} />
      </div>

      <div className="ud-panel">
        <div className="ud-panel-header">
          <span className="ud-panel-title">WPM Trend</span>
        </div>
        <div className="ud-panel-body">
          <WpmTrendChart results={trend} />
        </div>
      </div>

      <div className="ud-panel">
        <div className="ud-panel-header">
          <span className="ud-panel-title">Personal Best Progress</span>
        </div>
        <div className="ud-panel-body">
          <PersonalBestChart results={chronological} />
        </div>
      </div>

      <div className="ud-grid-2">
        <div className="ud-panel" style={{ marginBottom: 0 }}>
          <div className="ud-panel-header">
            <span className="ud-panel-title">Keyboard Error Heatmap</span>
          </div>
          <div className="ud-panel-body">
            {topErrors.length === 0 ? (
              <p className="sub" style={{ fontSize: 13, margin: 0 }}>No mistakes recorded yet — keep it that way!</p>
            ) : (
              <ErrorHeatmap entries={topErrors} />
            )}
          </div>
        </div>

        <div className="ud-panel" style={{ marginBottom: 0 }}>
          <div className="ud-panel-header">
            <span className="ud-panel-title">Daily Challenge</span>
          </div>
          <div className="ud-panel-body">
            <p className="sub" style={{ fontSize: 13, margin: "0 0 10px" }}>
              Type {DAILY_CHALLENGE_WORDS} words today ({todayWords}/{DAILY_CHALLENGE_WORDS})
            </p>
            <div className="ud-progress">
              <div className="ud-progress-bar" style={{ width: `${challengeProgress}%` }} />
            </div>
            {challengeProgress >= 100 && (
              <p style={{ color: "var(--good-text)", fontSize: 13, marginTop: 8, marginBottom: 0 }}>✓ Challenge complete!</p>
            )}
          </div>
        </div>
      </div>

      <div className="ud-panel" style={{ marginBottom: 0 }}>
        <div className="ud-panel-header">
          <span className="ud-panel-title">Achievements</span>
        </div>
        <div className="ud-panel-body">
          <div className="ud-achievement-grid">
            {achievements.map((a) => (
              <div key={a.key} className={`ud-achievement${a.earned ? " is-earned" : ""}`}>
                {a.earned ? "🏅" : "🔒"} {a.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="ud-stat-card">
      <div className="ud-stat-value">{value}</div>
      <div className="ud-stat-label">{label}</div>
    </div>
  );
}

// Shared renderer for both the raw WPM Trend panel and the Personal Best
// Progress panel below (Phase 1, item 4 — "a personal-best history graph
// beyond the current trend line") — same axes/gridline treatment, just a
// different values array and stroke color per caller.
function LineChart({ values, color, ariaLabel, emptyLabel }: { values: number[]; color: string; ariaLabel: string; emptyLabel: string }) {
  if (values.length < 2) {
    return <p className="sub" style={{ fontSize: 13, margin: 0 }}>{emptyLabel}</p>;
  }
  const width = 600;
  const height = 160;
  const padding = 20;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(max - min, 1);
  const step = (width - padding * 2) / (values.length - 1);

  const points = values.map((v, i) => {
    const x = padding + i * step;
    const y = height - padding - ((v - min) / range) * (height - padding * 2);
    return `${x},${y}`;
  });

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto" }} role="img" aria-label={ariaLabel}>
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
      <polyline points={points.join(" ")} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      <text x={padding} y={14} fontSize={11} fill="var(--muted)">{max} WPM</text>
      <text x={padding} y={height - 6} fontSize={11} fill="var(--muted)">{min} WPM</text>
    </svg>
  );
}

function WpmTrendChart({ results }: { results: TestResult[] }) {
  return (
    <LineChart
      values={results.map((r) => r.wpm)}
      color="var(--brand)"
      ariaLabel="WPM trend chart"
      emptyLabel="Take a few more tests to see a trend line."
    />
  );
}

// Running best-ever WPM at each point in the full history, not just the
// last 20 like the trend line — a staircase that only ever goes up, so it
// reads as pure progress instead of session-to-session noise.
function PersonalBestChart({ results }: { results: TestResult[] }) {
  const values = results.reduce<number[]>((acc, r) => {
    const prevBest = acc.length ? acc[acc.length - 1] : 0;
    acc.push(Math.max(prevBest, r.wpm));
    return acc;
  }, []);
  return (
    <LineChart
      values={values}
      color="var(--good)"
      ariaLabel="Personal best WPM progress chart"
      emptyLabel="Take a few more tests to see your best-WPM progress."
    />
  );
}

function ErrorHeatmap({ entries }: { entries: [string, number][] }) {
  const max = Math.max(...entries.map(([, count]) => count), 1);
  return (
    <div>
      {entries.map(([ch, count]) => (
        <div key={ch} className="ud-heatmap-row">
          <span className="ud-heatmap-key">{ch === " " ? "⎵" : ch}</span>
          <div className="ud-progress" style={{ flex: 1, marginTop: 0 }}>
            <div className="ud-progress-bar is-bad" style={{ width: `${(count / max) * 100}%` }} />
          </div>
          <span className="ud-heatmap-count">{count}</span>
        </div>
      ))}
    </div>
  );
}
