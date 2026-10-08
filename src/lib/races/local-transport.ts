import type { PresenceEntry, RaceTransport, TransportChannel } from "./transport";

// Same-browser stand-in for Supabase Realtime, built on BroadcastChannel:
// every tab on this device can race every other tab. Used when Supabase
// isn't configured, or when NEXT_PUBLIC_RACE_TRANSPORT=local is set — handy
// for trying races with two tabs before (or without) touching Realtime.
// It reimplements the one Presence behavior the race client relies on:
// tabs announce themselves, re-announce on a heartbeat, and are dropped
// when the heartbeat stops (closed tab / crashed tab).

const HEARTBEAT_MS = 1000;
const STALE_MS = 3500;

interface Message {
  t: "presence" | "hello" | "bc";
  key?: string;
  /** null = this key left. */
  data?: unknown;
  event?: string;
  payload?: unknown;
}

export function createLocalTransport(): RaceTransport {
  return {
    kind: "local",
    async join(topic, opts): Promise<TransportChannel> {
      const bc = new BroadcastChannel(`tg-local-${topic}`);
      const remote = new Map<string, { data: unknown; seen: number }>();
      let mine: unknown = null;
      let tracking = false;

      const list = (): PresenceEntry[] => {
        const entries: PresenceEntry[] = [...remote].map(([key, v]) => ({ key, data: v.data }));
        if (tracking) entries.push({ key: opts.presenceKey, data: mine });
        return entries;
      };
      const announce = () => {
        if (tracking) bc.postMessage({ t: "presence", key: opts.presenceKey, data: mine } satisfies Message);
      };

      bc.onmessage = (ev: MessageEvent<Message>) => {
        const m = ev.data;
        if (m.t === "presence" && m.key) {
          if (m.data === null || m.data === undefined) remote.delete(m.key);
          else remote.set(m.key, { data: m.data, seen: Date.now() });
          opts.onPresence(list());
        } else if (m.t === "hello") {
          announce();
        } else if (m.t === "bc" && m.event && opts.events.includes(m.event)) {
          opts.onBroadcast(m.event, m.payload);
        }
      };

      const heartbeat = setInterval(() => {
        announce();
        const cutoff = Date.now() - STALE_MS;
        let dropped = false;
        for (const [key, v] of remote) {
          if (v.seen < cutoff) {
            remote.delete(key);
            dropped = true;
          }
        }
        if (dropped) opts.onPresence(list());
      }, HEARTBEAT_MS);

      bc.postMessage({ t: "hello" } satisfies Message);

      return {
        async track(data) {
          mine = data;
          tracking = true;
          announce();
          opts.onPresence(list());
        },
        async untrack() {
          if (!tracking) return;
          tracking = false;
          bc.postMessage({ t: "presence", key: opts.presenceKey, data: null } satisfies Message);
        },
        async send(event, payload) {
          bc.postMessage({ t: "bc", event, payload } satisfies Message);
        },
        async leave() {
          if (tracking) {
            tracking = false;
            bc.postMessage({ t: "presence", key: opts.presenceKey, data: null } satisfies Message);
          }
          clearInterval(heartbeat);
          bc.close();
        },
      };
    },
  };
}
