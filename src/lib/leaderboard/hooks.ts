"use client";

import { useEffect, useRef, useState } from "react";
import {
  fetchBoard,
  fetchBoardCountries,
  fetchLeaderboardProfile,
  fetchMyRank,
} from "./api";
import type { ApiResult, BoardKind, BoardPage, BoardPeriod, CountryCount, LeaderboardProfile, MyRank } from "./types";

/**
 * Runs `load` whenever `key` changes and returns its result — or undefined
 * while the result for the CURRENT key is still on its way (so a stale board
 * never shows under a new tab). `key === null` means "nothing to load".
 * A result for a key you've already moved away from is dropped.
 */
function useKeyed<T>(key: string | null, load: () => Promise<T>): T | undefined {
  const [state, setState] = useState<{ key: string; value: T } | null>(null);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });
  useEffect(() => {
    if (key === null) return;
    let active = true;
    loadRef.current().then((value) => {
      if (active) setState({ key, value });
    });
    return () => {
      active = false;
    };
  }, [key]);
  return state !== null && state.key === key ? state.value : undefined;
}

export interface BoardQuery {
  board: BoardKind;
  period: BoardPeriod;
  /** null = worldwide. */
  country: string | null;
  /** The signed-in viewer, for "your rank". null = signed out. */
  userId: string | null;
  /** Bump to reload (after joining or leaving). */
  version: number;
}

export interface BoardData {
  page: ApiResult<BoardPage>;
  mine: ApiResult<MyRank | null> | null;
}

/** One board page plus the viewer's own rank. undefined while loading. */
export function useBoard(q: BoardQuery): BoardData | undefined {
  const { board, period, country, userId, version } = q;
  // The race board has no time ranges — always ask for all-time so toggling a stale period never refetches it.
  const effectivePeriod: BoardPeriod = board === "race" ? "all" : period;
  const key = `${board}|${effectivePeriod}|${country ?? "*"}|${userId ?? "-"}|${version}`;
  return useKeyed(key, async () => {
    const [page, mine] = await Promise.all([
      fetchBoard(board, effectivePeriod, country),
      userId ? fetchMyRank(board, effectivePeriod, country) : Promise.resolve(null),
    ]);
    return { page, mine };
  });
}

/** Countries with ranked players on a board (feeds the country picker). undefined while loading. */
export function useBoardCountries(board: BoardKind, period: BoardPeriod, version: number): ApiResult<CountryCount[]> | undefined {
  const effectivePeriod: BoardPeriod = board === "race" ? "all" : period;
  return useKeyed(`${board}|${effectivePeriod}|${version}`, () => fetchBoardCountries(board, effectivePeriod));
}

/** The signed-in player's own leaderboard settings. undefined while loading; null key when signed out. */
export function useLeaderboardProfile(userId: string | null, version: number): ApiResult<LeaderboardProfile> | undefined {
  return useKeyed(userId ? `${userId}|${version}` : null, fetchLeaderboardProfile);
}
