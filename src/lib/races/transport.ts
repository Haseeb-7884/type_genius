// The only thing the race client knows about the network. Two
// implementations: Supabase Realtime (production) and a same-browser
// BroadcastChannel stand-in (local testing — see local-transport.ts).

export interface PresenceEntry {
  key: string;
  data: unknown;
}

export interface JoinOptions {
  presenceKey: string;
  /** Broadcast event names to deliver to onBroadcast. */
  events: string[];
  onBroadcast: (event: string, payload: unknown) => void;
  /** Called with the complete presence list after every join/leave/update. */
  onPresence: (entries: PresenceEntry[]) => void;
  /** The connection dropped after a successful join. Never fires for a
   * channel this client closed itself via leave(). */
  onClosed?: () => void;
  /** The connection came back on its own after onClosed. */
  onReconnected?: () => void;
}

export interface TransportChannel {
  track(data: unknown): Promise<void>;
  untrack(): Promise<void>;
  /** Delivered to everyone else on the topic (never echoed back). */
  send(event: string, payload: unknown): Promise<void>;
  leave(): Promise<void>;
}

export interface RaceTransport {
  readonly kind: "supabase" | "local";
  join(topic: string, opts: JoinOptions): Promise<TransportChannel>;
}
