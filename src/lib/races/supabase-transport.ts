import { createClient } from "@/lib/supabase/client";
import type { PresenceEntry, RaceTransport, TransportChannel } from "./transport";

const JOIN_TIMEOUT_MS = 10000;

/**
 * Supabase Realtime transport. Uses public Broadcast + Presence channels, so
 * it needs no tables, no RLS policies and no server — just Realtime enabled
 * on the project (the default). Guests connect with the anon key exactly
 * like signed-in users do.
 */
export function createSupabaseTransport(): RaceTransport {
  return {
    kind: "supabase",
    join(topic, opts) {
      const supabase = createClient();
      const channel = supabase.channel(topic, {
        config: { broadcast: { self: false }, presence: { key: opts.presenceKey } },
      });

      for (const event of opts.events) {
        channel.on("broadcast", { event }, ({ payload }) => opts.onBroadcast(event, payload));
      }
      channel.on("presence", { event: "sync" }, () => {
        const state = channel.presenceState() as Record<string, unknown[]>;
        const entries: PresenceEntry[] = Object.entries(state).flatMap(([key, metas]) => {
          const first = metas[0] as Record<string, unknown> | undefined;
          if (!first) return [];
          const { presence_ref: _ref, ...data } = first;
          void _ref;
          return [{ key, data }];
        });
        opts.onPresence(entries);
      });

      return new Promise<TransportChannel>((resolve, reject) => {
        let settled = false;
        // Set the moment WE close the channel. Supabase reports our own
        // removeChannel() as a "CLOSED" status too, which is not a dropped
        // connection — without this flag, leaving the lobby when a race
        // starts raised a false "Connection lost" error mid-race.
        let leaving = false;
        // True between a real drop and the automatic rejoin.
        let dropped = false;
        const fail = (error: Error) => {
          settled = true;
          leaving = true;
          clearTimeout(timer);
          void supabase.removeChannel(channel);
          reject(error);
        };
        const timer = setTimeout(() => fail(new Error("Realtime join timed out")), JOIN_TIMEOUT_MS);

        const reportDrop = () => {
          if (leaving || dropped) return;
          dropped = true;
          opts.onClosed?.();
        };

        channel.subscribe((status) => {
          if (status === "SUBSCRIBED") {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              resolve({
                async track(data) {
                  await channel.track(data as Record<string, unknown>);
                },
                async untrack() {
                  await channel.untrack();
                },
                async send(event, payload) {
                  await channel.send({ type: "broadcast", event, payload });
                },
                async leave() {
                  leaving = true;
                  await supabase.removeChannel(channel);
                },
              });
            } else if (dropped && !leaving) {
              // Supabase rejoined on its own after a real drop.
              dropped = false;
              opts.onReconnected?.();
            }
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            if (!settled) fail(new Error(`Realtime join failed: ${status}`));
            else reportDrop();
          } else if (status === "CLOSED" && settled) {
            reportDrop();
          }
        });
      });
    },
  };
}
