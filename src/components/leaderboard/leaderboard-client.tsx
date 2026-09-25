"use client";

import Link from "next/link";
import { getGuestResults } from "@/lib/typing/guest-storage";
import { useDashboardBase } from "@/lib/dashboard-base";

export function LeaderboardClient() {
  const base = useDashboardBase();
  const top = [...getGuestResults()].sort((a, b) => b.wpm - a.wpm).slice(0, 10);

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">LEADERBOARD</span>
      <h1 style={{ margin: "10px 0 6px" }}>Your Leaderboard</h1>
      <p className="sub" style={{ marginBottom: 22, maxWidth: 600 }}>
        This shows your own best runs ranked against each other, synced across your devices
        if you&apos;re signed in. A real cross-student leaderboard is a separate, later build —
        accounts exist now, but no one&apos;s ranked against anyone else yet.
      </p>

      {top.length === 0 ? (
        <div className="card" style={{ maxWidth: 520 }}>
          <h2 style={{ margin: "0 0 6px" }}>No runs yet</h2>
          <p className="sub">Take a test to claim rank #1 on your own leaderboard.</p>
          <div style={{ marginTop: 16 }}>
            <Link className="btn btn-primary" href={`${base}/test`}>Take a Typing Test →</Link>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "hidden", maxWidth: 640 }}>
          {top.map((r, i) => (
            <div
              key={`${r.createdAt ?? "x"}-${i}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "14px 18px",
                borderBottom: i === top.length - 1 ? "none" : "1px solid var(--line)",
              }}
            >
              <span style={{ fontSize: 18, fontWeight: 900, width: 28, color: i === 0 ? "var(--gold)" : "var(--muted)" }}>
                {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
              </span>
              <span style={{ fontWeight: 700, flex: 1 }}>You</span>
              <span className="sub" style={{ fontSize: 13 }}>{r.accuracy}% acc</span>
              <span style={{ fontWeight: 900, width: 70, textAlign: "right" }}>{r.wpm} WPM</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
