"use client";

import { useState } from "react";
import { getGuestResults } from "@/lib/typing/guest-storage";
import { TypingTest } from "@/components/typing/typing-test";
import type { TestResult } from "@/lib/types";

function formatDate(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function BenchmarkClient() {
  // Bumped by onComplete to force a fresh read of localStorage after a run —
  // TypingTest owns its own internal state, so this is how the page notices.
  const [, setVersion] = useState(0);
  const history = getGuestResults()
    .filter((r) => r.isBenchmark)
    .slice(0, 10);

  return (
    <div>
      <TypingTest
        variant="benchmark"
        heading="2-Minute Benchmark"
        subheading="A fixed benchmark, tracked separately so you can compare progress apples-to-apples over time."
        onComplete={() => setVersion((v) => v + 1)}
      />
      <div className="wrap" style={{ paddingBottom: 60 }}>
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>Your Benchmark History</h2>
        {history.length === 0 ? (
          <p className="sub">Your first benchmark result will show up here.</p>
        ) : (
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--line)" }}>
                    <th style={cellHead}>Date</th>
                    <th style={{ ...cellHead, textAlign: "right" }}>WPM</th>
                    <th style={{ ...cellHead, textAlign: "right" }}>Accuracy</th>
                    <th style={{ ...cellHead, textAlign: "right" }}>Net WPM</th>
                    <th style={{ ...cellHead, textAlign: "right" }}>Trend</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((r: TestResult, i: number) => {
                    const prev = history[i + 1];
                    const delta = prev ? r.wpm - prev.wpm : 0;
                    return (
                      <tr key={`${r.createdAt ?? "x"}-${i}`} style={{ borderBottom: "1px solid var(--line)" }}>
                        <td style={cell}>{formatDate(r.createdAt)}</td>
                        <td style={{ ...cell, textAlign: "right" }}>{r.wpm}</td>
                        <td style={{ ...cell, textAlign: "right" }}>{r.accuracy}%</td>
                        <td style={{ ...cell, textAlign: "right" }}>{r.netWpm}</td>
                        <td style={{ ...cell, textAlign: "right" }}>
                          {prev ? (delta > 0 ? `▲ +${delta}` : delta < 0 ? `▼ ${delta}` : "—") : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const cellHead: React.CSSProperties = {
  textAlign: "left",
  padding: "14px 16px",
  fontSize: 11,
  fontWeight: 800,
  color: "var(--muted)",
  textTransform: "uppercase",
};
const cell: React.CSSProperties = { padding: "12px 16px" };
