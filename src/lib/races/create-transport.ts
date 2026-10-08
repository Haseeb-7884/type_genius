import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createLocalTransport } from "./local-transport";
import { createSupabaseTransport } from "./supabase-transport";
import type { RaceTransport } from "./transport";

/** Supabase Realtime when configured; otherwise (or when
 * NEXT_PUBLIC_RACE_TRANSPORT=local) the same-browser stand-in. */
export function createRaceTransport(): RaceTransport {
  const forceLocal = process.env.NEXT_PUBLIC_RACE_TRANSPORT === "local";
  return !forceLocal && isSupabaseConfigured() ? createSupabaseTransport() : createLocalTransport();
}
