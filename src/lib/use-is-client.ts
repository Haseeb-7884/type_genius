"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** false during server render AND the hydration pass, true afterwards.
 * Gate anything that reads browser-only state (localStorage, window) behind
 * this so the first client render matches the server HTML exactly — the same
 * hydration-mismatch class fixed in typing-test.tsx and home-client.tsx. */
export function useIsClient(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
