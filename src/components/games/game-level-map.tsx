"use client";

import Link from "next/link";
import { GAME_LEVEL_COUNT } from "@/lib/games/levels";
import { useDashboardBase } from "@/lib/dashboard-base";

interface Props {
  title: string;
  blurb: string;
  unlockedLevel: number;
  onSelect: (level: number) => void;
}

/**
 * Shown before a game starts (see game-with-levels.tsx) — a grid of
 * GAME_LEVEL_COUNT tiles, locked past unlockedLevel. Shared by every
 * implemented game rather than each having its own, since the mechanic
 * (finish a level to unlock the next) is identical across all of them —
 * see lib/games/levels.ts.
 */
export function GameLevelMap({ title, blurb, unlockedLevel, onSelect }: Props) {
  const base = useDashboardBase();
  const levels = Array.from({ length: GAME_LEVEL_COUNT }, (_, i) => i + 1);

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
        <div>
          <span className="eyebrow">ARCADE</span>
          <h1 style={{ margin: "10px 0 6px" }}>{title}</h1>
          <p className="sub" style={{ marginBottom: 22, maxWidth: 520 }}>{blurb} Finish a level to unlock the next.</p>
        </div>
        <Link className="btn" href={`${base}/games`}>← Back to Arcade</Link>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(88px, 1fr))", gap: 12, maxWidth: 640 }}>
        {levels.map((lvl) => {
          const locked = lvl > unlockedLevel;
          return (
            <button
              key={lvl}
              type="button"
              className="card"
              disabled={locked}
              onClick={() => onSelect(lvl)}
              style={{
                textAlign: "center",
                padding: "16px 8px",
                cursor: locked ? "not-allowed" : "pointer",
                opacity: locked ? 0.45 : 1,
              }}
            >
              <div style={{ fontSize: 20, fontWeight: 900 }}>{locked ? "🔒" : lvl}</div>
              <div className="sub" style={{ fontSize: 10, fontWeight: 800, marginTop: 4 }}>
                {locked ? "LOCKED" : `LEVEL ${lvl}`}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
