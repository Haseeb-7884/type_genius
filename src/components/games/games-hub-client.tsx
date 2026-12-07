"use client";

import { useMemo, useState, type ComponentType, type CSSProperties } from "react";
import Link from "next/link";
import { GAMES_CATALOG, type GameEntry } from "@/lib/games/catalog";
import { getGameStat, type LocalGameStat } from "@/lib/storage/game-stats";
import { useDashboardBase } from "@/lib/dashboard-base";
import { useIsClient } from "@/lib/use-is-client";
import { GAME_LEVEL_COUNT } from "@/lib/games/levels";
import {
  ArrowRightIcon,
  CalculatorIcon,
  ClockIcon,
  CloseIcon,
  GridIcon,
  SearchIcon,
  TargetIcon,
  TimerIcon,
  ZapIcon,
  type IconProps,
} from "@/components/dashboard/icons";
import "./games.css";

const CATEGORIES = ["All", "Speed", "Accuracy", "Memory", "Reflex", "Math"] as const;
type Category = (typeof CATEGORIES)[number];

const CATEGORY_ICON: Record<GameEntry["category"], ComponentType<IconProps>> = {
  Speed: TimerIcon,
  Accuracy: TargetIcon,
  Memory: GridIcon,
  Reflex: ZapIcon,
  Math: CalculatorIcon,
};

const PLAYABLE_TOTAL = GAMES_CATALOG.filter((g) => g.implemented).length;
const SOON_TOTAL = GAMES_CATALOG.length - PLAYABLE_TOTAL;

function indexStyle(index: number): CSSProperties {
  return { ["--i" as string]: index } as CSSProperties;
}

function PlayCard({
  game,
  stat,
  base,
  index,
}: {
  game: GameEntry;
  stat: LocalGameStat | undefined;
  base: string;
  index: number;
}) {
  const Icon = CATEGORY_ICON[game.category];
  const played = !!stat && stat.playedCount > 0;
  const level = stat?.unlockedLevel ?? 1;
  const pct = Math.round((level / GAME_LEVEL_COUNT) * 100);

  return (
    <Link href={`${base}/games/${game.key}`} className="gm-card gm-play" style={indexStyle(index)}>
      <div className="gm-card-top">
        <span className="gm-icon" aria-hidden>
          <Icon width={22} height={22} />
        </span>
        <span className={`gm-diff gm-diff-${game.difficulty.toLowerCase()}`}>{game.difficulty}</span>
      </div>
      <span className="gm-kicker">{game.category}</span>
      <h3 className="gm-title">{game.title}</h3>
      <p className="gm-blurb">{game.blurb}</p>

      <div className="gm-level">
        <div className="gm-level-head">
          <span>
            Level {level} of {GAME_LEVEL_COUNT} unlocked
          </span>
          <span>{played ? `Best ${stat.bestScore}` : "Not played yet"}</span>
        </div>
        <div className="gm-track" aria-hidden>
          <span style={{ width: `${pct}%` }} />
        </div>
      </div>

      <span className="gm-cta">
        {played ? "Play again" : "Play now"} <ArrowRightIcon aria-hidden width={16} height={16} />
      </span>
    </Link>
  );
}

function SoonCard({ game, index }: { game: GameEntry; index: number }) {
  const Icon = CATEGORY_ICON[game.category];
  return (
    <div className="gm-card gm-soon" style={indexStyle(index)}>
      <div className="gm-card-top">
        <span className="gm-icon" aria-hidden>
          <Icon width={22} height={22} />
        </span>
        <span className={`gm-diff gm-diff-${game.difficulty.toLowerCase()}`}>{game.difficulty}</span>
      </div>
      <span className="gm-kicker">{game.category}</span>
      <h3 className="gm-title">{game.title}</h3>
      <p className="gm-blurb">{game.blurb}</p>
      <span className="gm-soon-tag">
        <ClockIcon aria-hidden width={14} height={14} /> Coming soon
      </span>
    </div>
  );
}

export function GamesHubClient() {
  const base = useDashboardBase();
  // Personal bests live in localStorage, which the server can't see: read
  // them only after hydration so the first client render matches the
  // server HTML.
  const isClient = useIsClient();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("All");

  const stats = useMemo<Record<string, LocalGameStat>>(() => {
    if (!isClient) return {};
    return Object.fromEntries(
      GAMES_CATALOG.filter((g) => g.implemented).map((g) => [g.key, getGameStat(g.key)])
    );
  }, [isClient]);
  const totalPlays = Object.values(stats).reduce((sum, s) => sum + s.playedCount, 0);

  const counts = useMemo(() => {
    const result: Record<Category, number> = { All: GAMES_CATALOG.length, Speed: 0, Accuracy: 0, Memory: 0, Reflex: 0, Math: 0 };
    for (const g of GAMES_CATALOG) result[g.category] += 1;
    return result;
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = GAMES_CATALOG.filter((g) => {
    const matchesCategory = category === "All" || g.category === category;
    const matchesQuery = !q || g.title.toLowerCase().includes(q) || g.blurb.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });
  const playable = filtered.filter((g) => g.implemented);
  const soon = filtered.filter((g) => !g.implemented);

  return (
    <div className="gm-root">
      <div className="wrap">
        <header className="gm-head">
          <span className="gm-eyebrow">Play &amp; Compete · Games</span>
          <h1 className="gm-h1">Typing games</h1>
          <p className="gm-lead">
            Train speed, accuracy and reflexes by playing. {PLAYABLE_TOTAL} games are ready to play, {SOON_TOTAL}{" "}
            more are on the way. No account needed.
          </p>
          <div className="gm-chips-row">
            <span className="gm-badge gm-badge-live">
              <span className="gm-dot" aria-hidden /> {PLAYABLE_TOTAL} playable now
            </span>
            <span className="gm-badge">{SOON_TOTAL} coming soon</span>
            {totalPlays > 0 && <span className="gm-badge">{totalPlays} plays so far</span>}
          </div>
        </header>

        <div className="gm-toolbar">
          <label className="gm-search">
            <SearchIcon aria-hidden width={18} height={18} />
            <span className="gm-visually-hidden">Search games</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games…"
            />
            {query && (
              <button type="button" className="gm-clear" onClick={() => setQuery("")} aria-label="Clear search">
                <CloseIcon aria-hidden width={14} height={14} />
              </button>
            )}
          </label>

          <div className="gm-filters" role="group" aria-label="Filter by category">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                className={`gm-filter${category === c ? " is-on" : ""}`}
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
              >
                {c}
                <span className="gm-filter-count">{counts[c]}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="gm-result-count" aria-live="polite">
          Showing {filtered.length} of {GAMES_CATALOG.length} games
        </p>

        {playable.length > 0 && (
          <section className="gm-section" aria-labelledby="gm-play-title">
            <div className="gm-section-head">
              <h2 id="gm-play-title" className="gm-h2">
                Play now
              </h2>
              <span className="gm-count">{playable.length}</span>
            </div>
            <div className="gm-grid gm-grid-play">
              {playable.map((g, i) => (
                <PlayCard key={g.key} game={g} stat={stats[g.key]} base={base} index={i} />
              ))}
            </div>
          </section>
        )}

        {soon.length > 0 && (
          <section className="gm-section" aria-labelledby="gm-soon-title">
            <div className="gm-section-head">
              <h2 id="gm-soon-title" className="gm-h2">
                Coming soon
              </h2>
              <span className="gm-count">{soon.length}</span>
            </div>
            <p className="gm-section-sub">These are being built. They will show up here as they launch.</p>
            <div className="gm-grid gm-grid-soon">
              {soon.map((g, i) => (
                <SoonCard key={g.key} game={g} index={i} />
              ))}
            </div>
          </section>
        )}

        {filtered.length === 0 && (
          <div className="gm-empty">
            <span className="gm-empty-icon" aria-hidden>
              <SearchIcon width={24} height={24} />
            </span>
            <p className="gm-empty-title">No games match your search</p>
            <p className="gm-sub">Try a different word, or clear the filters to see every game.</p>
            <button
              type="button"
              className="tg-btn tg-btn-secondary"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
