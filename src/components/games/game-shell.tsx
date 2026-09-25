"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useDashboardBase } from "@/lib/dashboard-base";

export function GameShell({
  title,
  stats,
  gameOver,
  finalScore,
  bestScore,
  onRestart,
  children,
}: {
  title: string;
  stats: { label: string; value: string | number }[];
  gameOver: boolean;
  finalScore?: number;
  bestScore?: number;
  onRestart: () => void;
  children: ReactNode;
}) {
  const base = useDashboardBase();
  return (
    <div className="wrap" style={{ paddingTop: 24, paddingBottom: 60 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
        <div>
          <span className="eyebrow">ARCADE</span>
          <h1 style={{ margin: "10px 0 0", fontSize: 26 }}>{title}</h1>
        </div>
        <Link className="btn" href={`${base}/games`}>← Exit to Arcade</Link>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
        {stats.map((s) => (
          <div key={s.label} className="card" style={{ padding: "10px 16px", textAlign: "center", minWidth: 90 }}>
            <div style={{ fontSize: 20, fontWeight: 900 }}>{s.value}</div>
            <div className="sub" style={{ fontSize: 10, fontWeight: 800 }}>{s.label.toUpperCase()}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ position: "relative", minHeight: 320 }}>
        {children}
        {gameOver && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "var(--card)",
              opacity: 0.98,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              borderRadius: 20,
            }}
          >
            <span className="eyebrow">GAME OVER</span>
            <div style={{ fontSize: 36, fontWeight: 900 }}>{finalScore}</div>
            {typeof bestScore === "number" && (
              <p className="sub" style={{ margin: 0 }}>Personal best: {bestScore}</p>
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button className="btn btn-primary" onClick={onRestart}>Play Again</button>
              <Link className="btn" href={`${base}/games`}>Back to Arcade</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
