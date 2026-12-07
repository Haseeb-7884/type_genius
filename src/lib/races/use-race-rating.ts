"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  commitRating,
  fetchRemoteRating,
  getLocalRating,
  type SavedRatingChange,
  type StoredRating,
} from "./rating-store";
import type { RaceOutcome } from "./types";

/**
 * The current player's skill rating as React state. Guests read it from this
 * device; a signed-in player's comes from their account (falling back to the
 * device value if the account can't be read). `ready` is false until the
 * account rating has loaded, so a race is never joined with a stale number.
 */
export function useRaceRating(userId: string | null, authLoading: boolean) {
  const [local, setLocal] = useState<StoredRating>(() => getLocalRating());
  const [remote, setRemote] = useState<{ userId: string; value: StoredRating | null } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchRemoteRating().then((value) => {
      if (active) setRemote({ userId, value });
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const remoteForUser = userId && remote?.userId === userId ? remote : null;
  const ready = !authLoading && (!userId || remoteForUser !== null);
  const rating = remoteForUser?.value ?? local;

  // The race-finished listener is registered once, so it reads the latest
  // values through refs rather than closing over stale ones.
  const live = useRef({ userId, rating });
  useEffect(() => {
    live.current = { userId, rating };
  }, [userId, rating]);

  const commit = useCallback(async (outcome: RaceOutcome, raceUnverified = false): Promise<SavedRatingChange> => {
    const { userId: uid, rating: current } = live.current;
    const { change, next, onAccount } = await commitRating(outcome, Boolean(uid), current, raceUnverified);
    if (uid) setRemote({ userId: uid, value: next });
    if (!onAccount) setLocal(next);
    return change;
  }, []);

  return { rating, ready, commit };
}
