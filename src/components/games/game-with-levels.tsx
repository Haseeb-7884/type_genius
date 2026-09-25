"use client";

import { useState, type ComponentType } from "react";
import { GameLevelMap } from "./game-level-map";
import { getUnlockedLevel } from "@/lib/storage/game-stats";

/**
 * Gate a game behind its level map instead of dropping straight into
 * play — used by the two dynamic game routes (app/(site)/games/[key] and
 * app/dashboard/games/[key]) instead of rendering each game component
 * directly. Picking a level renders the game itself with that level as a
 * prop; the game's own "Exit/Back to Arcade" links (game-shell.tsx)
 * already return to the arcade hub, not back to this map — replaying just
 * re-enters here and shows whatever got unlocked.
 */
export function GameWithLevels({
  gameKey,
  title,
  blurb,
  Component,
}: {
  gameKey: string;
  title: string;
  blurb: string;
  Component: ComponentType<{ level: number }>;
}) {
  // Lazy initializer — same SSR-safe pattern getGameStat()'s callers
  // already use elsewhere (e.g. word-rush.tsx's `best` state): reads 1 on
  // the server (localStorage is unavailable there), then the real value on
  // the client's first render.
  const [unlockedLevel] = useState(() => getUnlockedLevel(gameKey));
  const [level, setLevel] = useState<number | null>(null);

  if (level === null) {
    return <GameLevelMap title={title} blurb={blurb} unlockedLevel={unlockedLevel} onSelect={setLevel} />;
  }
  return <Component level={level} />;
}
