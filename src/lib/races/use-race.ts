"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { randomPassage } from "@/lib/typing/text-library";
import { RaceClient } from "./client";
import { createRaceTransport } from "./create-transport";
import type { RaceSnapshot } from "./types";

/** One RaceClient per mounted races page, exposed as live React state. */
export function useRace(): { client: RaceClient; snapshot: RaceSnapshot } {
  const [client] = useState(() => new RaceClient({ transport: createRaceTransport(), pickText: randomPassage }));
  const snapshot = useSyncExternalStore(client.subscribe, client.getSnapshot, client.getServerSnapshot);

  useEffect(() => {
    // pagehide covers closing the tab / navigating away outright, where React
    // cleanup doesn't reliably run — a clean leave beats waiting for Presence to time out.
    const onHide = () => client.leave();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      client.leave();
    };
  }, [client]);

  return { client, snapshot };
}
