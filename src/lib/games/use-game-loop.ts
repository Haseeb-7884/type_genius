"use client";

import { useEffect, useRef } from "react";

/**
 * Shared game-loop primitive: runs `onTick(elapsedMs)` on a fixed interval
 * while `running` is true, and always cleans up on unmount/stop. All actual
 * state updates belong INSIDE the onTick callback you pass in — never in a
 * plain effect body — to satisfy react-hooks/set-state-in-effect. Elapsed
 * time is computed here (inside the interval callback), not during render,
 * to satisfy react-hooks/purity.
 */
export function useGameLoop({
  running,
  intervalMs = 100,
  onTick,
}: {
  running: boolean;
  intervalMs?: number;
  onTick: (elapsedMs: number) => void;
}) {
  const startRef = useRef<number | null>(null);
  const onTickRef = useRef(onTick);

  useEffect(() => {
    onTickRef.current = onTick;
  }, [onTick]);

  useEffect(() => {
    if (!running) {
      startRef.current = null;
      return;
    }
    startRef.current = Date.now();
    const id = setInterval(() => {
      const elapsed = Date.now() - (startRef.current ?? Date.now());
      onTickRef.current(elapsed);
    }, intervalMs);
    return () => clearInterval(id);
  }, [running, intervalMs]);
}
