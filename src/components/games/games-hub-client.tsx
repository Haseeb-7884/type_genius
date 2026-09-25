"use client";

import { useState } from "react";
import Link from "next/link";
import { GAMES_CATALOG } from "@/lib/games/catalog";
import { getGameStat } from "@/lib/storage/game-stats";
import { useDashboardBase } from "@/lib/dashboard-base";
import { GAME_LEVEL_COUNT } from "@/lib/games/levels";

const CATEGORIES = ["All", "Speed", "Accuracy", "Memory", "Reflex", "Math"] as const;

export function GamesHubClient() {
  const base = useDashboardBase();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");

  const filtered = GAMES_CATALOG.filter((g) => {
    const matchesQuery = g.title.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === "All" || g.category === category;
    return matchesQuery && matchesCategory;
  });

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">ARCADE</span>
      <h1 style={{ margin: "10px 0 6px" }}>Arcade Games</h1>
      <p className="sub" style={{ marginBottom: 22, maxWidth: 560 }}>
        21 typing-based games. {GAMES_CATALOG.filter((g) => g.implemented).length} are playable now —
        the rest are on the way.
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search games…"
          style={{ padding: "9px 14px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--card)", color: "var(--text)", minWidth: 200 }}
        />
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {CATEGORIES.map((c) => (
            <button key={c} className={category === c ? "btn btn-primary" : "btn"} onClick={() => setCategory(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "var(--space-4)" }}>
        {filtered.map((g) => {
          const stat = g.implemented ? getGameStat(g.key) : null;
          const card = (
            <div className="card" style={{ opacity: g.implemented ? 1 : 0.6, height: "100%" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 17 }}>{g.title}</h3>
                <span className="pill" style={{ fontSize: 10 }}>{g.difficulty}</span>
              </div>
              <p className="sub" style={{ fontSize: 13, margin: "8px 0" }}>{g.blurb}</p>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                <span className="sub" style={{ fontSize: 11 }}>{g.category}</span>
                {g.implemented ? (
                  stat && stat.playedCount > 0 ? (
                    <span className="sub" style={{ fontSize: 11 }}>
                      Best: {stat.bestScore} · Lv {stat.unlockedLevel}/{GAME_LEVEL_COUNT}
                    </span>
                  ) : (
                    <span className="sub" style={{ fontSize: 11 }}>Lv 1/{GAME_LEVEL_COUNT}</span>
                  )
                ) : (
                  <span className="sub" style={{ fontSize: 11, fontStyle: "italic" }}>Coming soon</span>
                )}
              </div>
            </div>
          );
          return g.implemented ? (
            <Link key={g.key} href={`${base}/games/${g.key}`} style={{ display: "block" }}>
              {card}
            </Link>
          ) : (
            <div key={g.key}>{card}</div>
          );
        })}
      </div>
    </div>
  );
}
