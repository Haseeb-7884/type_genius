import {
  computeStandings,
  everyoneDone,
  parseLobbyPlayer,
  parseProgress,
  parseStart,
  raceWasCounted,
  sanitizeName,
  sortWaiting,
  toRacePlayer,
} from "./engine";
import { bandFor, groupFor } from "./matchmaking";
import { DEFAULT_PLAYER_RATING, opponentsFromStandings, sanitizeRating } from "./rating";
import type { PresenceEntry, RaceTransport, TransportChannel } from "./transport";
import {
  DEFAULT_RACE_CONFIG,
  type ActiveRace,
  type LobbyPlayer,
  type PlayerRating,
  type RaceConfig,
  type RaceOutcome,
  type RacePlayer,
  type RaceProgress,
  type RaceSnapshot,
  type RaceStart,
  type Standing,
} from "./types";

// ─────────────────────────────────────────────────────────────────────────
// How a serverless, skill-matched race works
//
//   1. Everyone who clicks "Find a race" joins ONE shared lobby channel and
//      publishes {id, name, joinedAt, rating, games} via Presence.
//   2. Every client runs the same grouping over that same presence list
//      (matchmaking.ts): players whose ratings fit inside each other's
//      search band share a group, and the band widens the longer someone
//      waits. Each group's longest-waiting member leads it — all clients
//      agree on that with no coordination.
//   3. When a group's leader sees ≥ minPlayers, it waits `lobbyGraceMs` (so
//      a third/fourth player can slip in, and so a transient disagreement
//      about who leads settles) and then broadcasts `race:start` with the
//      race id, the text and the group (names + ratings).
//   4. Everyone named in the message leaves the lobby (so the rest can form
//      the next race), joins its own `race` channel and counts down to "go".
//   5. Each racer measures themselves and broadcasts progress a few times a
//      second. Everyone ranks the same stream of messages, so everyone
//      reaches the same standings; each client saves its own result.
//
// Nothing here trusts another browser: every incoming message is validated
// and clamped (see engine.ts). Clients still self-report their typing, so
// ratings are only as trustworthy as that — the anti-cheat item on the
// roadmap is what will eventually make them tamper-proof.
// ─────────────────────────────────────────────────────────────────────────

const IDLE: RaceSnapshot = {
  phase: "idle",
  me: null,
  waiting: [],
  matched: [],
  band: 0,
  race: null,
  progress: {},
  left: [],
  standings: [],
  error: null,
};

const RACE_CONNECTION_LOST = "Connection lost — your result may be incomplete.";

// crypto.randomUUID() only exists in secure contexts (https / localhost); a
// dev server opened over a LAN IP would otherwise crash on "Find a race".
function defaultId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export interface RaceClientOptions {
  transport: RaceTransport;
  /** Picks the passage when this client ends up leading a race. */
  pickText: () => string;
  config?: Partial<RaceConfig>;
  now?: () => number;
  newId?: () => string;
}

type Timer = ReturnType<typeof setTimeout>;

export class RaceClient {
  readonly transportKind: RaceTransport["kind"];
  private readonly cfg: RaceConfig;
  private readonly transport: RaceTransport;
  private readonly pickText: () => string;
  private readonly now: () => number;
  private readonly newId: () => string;

  private snap: RaceSnapshot = IDLE;
  private listeners = new Set<() => void>();
  private finishListeners = new Set<(outcome: RaceOutcome) => void>();

  /** Bumped by every join()/leave() so late async work from an abandoned session is ignored. */
  private session = 0;
  private lobby: TransportChannel | null = null;
  private raceChannel: TransportChannel | null = null;
  private joinedAt = 0;
  private starting = false;
  private seenOnRace = new Set<string>();

  private startTimer: Timer | null = null;
  private lobbyTick: ReturnType<typeof setInterval> | null = null;
  private finishTimer: Timer | null = null;
  private trailingSend: Timer | null = null;
  private lastSent = 0;
  private pendingProgress: RaceProgress | null = null;
  private timers = new Set<Timer>();

  constructor(opts: RaceClientOptions) {
    this.transport = opts.transport;
    this.transportKind = opts.transport.kind;
    this.pickText = opts.pickText;
    this.cfg = { ...DEFAULT_RACE_CONFIG, ...opts.config };
    this.now = opts.now ?? (() => Date.now());
    this.newId = opts.newId ?? defaultId;
  }

  // ── external-store plumbing (for useSyncExternalStore) ─────────────────
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  getSnapshot = (): RaceSnapshot => this.snap;
  getServerSnapshot = (): RaceSnapshot => IDLE;

  /** Fires once per race when this client's result is final. */
  onFinish(listener: (outcome: RaceOutcome) => void): () => void {
    this.finishListeners.add(listener);
    return () => this.finishListeners.delete(listener);
  }

  private set(patch: Partial<RaceSnapshot>): void {
    this.snap = { ...this.snap, ...patch };
    for (const l of this.listeners) l();
  }

  private later(fn: () => void, ms: number): Timer {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, Math.max(0, ms));
    this.timers.add(t);
    return t;
  }

  // ── lobby ──────────────────────────────────────────────────────────────

  /** `rating` is the player's current skill rating; it decides who they're matched with. */
  async join(rawName: string, rating: PlayerRating = DEFAULT_PLAYER_RATING): Promise<void> {
    if (this.snap.phase !== "idle" && this.snap.phase !== "finished") return;
    this.cleanup();
    const session = ++this.session;
    const me: RacePlayer = { id: this.newId(), name: sanitizeName(rawName, "Racer"), ...sanitizeRating(rating) };
    this.set({ ...IDLE, phase: "connecting", me });

    try {
      const channel = await this.transport.join(this.cfg.lobbyTopic, {
        presenceKey: me.id,
        events: ["race:start"],
        onBroadcast: (event, payload) => this.onLobbyBroadcast(session, event, payload),
        onPresence: (entries) => this.onLobbyPresence(session, entries),
        onClosed: () => this.onLobbyClosed(session),
      });
      if (session !== this.session) {
        void channel.leave().catch(() => {});
        return;
      }
      this.lobby = channel;
      this.joinedAt = this.now();
      this.set({
        phase: "lobby",
        waiting: [{ ...me, joinedAt: this.joinedAt }],
        matched: [me.id],
        band: bandFor({ ...me, joinedAt: this.joinedAt }, this.now(), this.cfg),
      });
      // Widening search bands only form new groups if somebody re-checks as time passes.
      this.lobbyTick = setInterval(() => {
        if (session === this.session) this.evaluateLobby();
      }, this.cfg.lobbyTickMs);
      await channel.track({ id: me.id, name: me.name, joinedAt: this.joinedAt, rating: me.rating, games: me.games });
      if (session === this.session) this.evaluateLobby();
    } catch {
      if (session !== this.session) return;
      this.cleanup();
      this.set({
        ...IDLE,
        error: "Couldn't connect to live races. Check your connection and try again.",
      });
    }
  }

  /** Leave whatever this client is doing and go back to idle. Leaving
   * mid-race is a forfeit: if an opponent had started typing it's scored as
   * a loss, so quitting is never a way to dodge a rating drop. */
  leave(): void {
    this.concludeOnLeave();
    this.session++;
    this.cleanup();
    if (this.snap !== IDLE) this.set({ ...IDLE });
  }

  private concludeOnLeave(): void {
    const { race, me, phase, progress, left } = this.snap;
    if (phase !== "racing" || !race || !me) return;
    const finished = progress[me.id]?.finished ?? false;
    const standings = computeStandings(race.players, progress, finished ? left : [...new Set([...left, me.id])]);
    const outcome = this.outcomeFor(race, me, standings, !finished);
    if (outcome) for (const l of this.finishListeners) l(outcome);
  }

  private onLobbyPresence(session: number, entries: PresenceEntry[]): void {
    const me = this.snap.me;
    if (session !== this.session || this.snap.phase !== "lobby" || !me) return;

    const players: LobbyPlayer[] = [];
    for (const { data } of entries) {
      const player = parseLobbyPlayer(data);
      if (player) players.push(player);
    }
    // Presence can lag a moment behind our own join — never show a lobby without ourselves in it.
    if (!players.some((p) => p.id === me.id)) players.push({ ...me, joinedAt: this.joinedAt });

    this.set({ waiting: sortWaiting(players) });
    this.evaluateLobby();
  }

  private lobbyGroup(): LobbyPlayer[] {
    const me = this.snap.me;
    return me ? groupFor(this.snap.waiting, me.id, this.now(), this.cfg) : [];
  }

  private evaluateLobby(): void {
    const me = this.snap.me;
    if (this.snap.phase !== "lobby" || !me || this.starting) return;

    const group = this.lobbyGroup();
    const matched = group.map((p) => p.id);
    const band = bandFor({ ...me, joinedAt: this.joinedAt }, this.now(), this.cfg);
    const prev = this.snap.matched;
    if (band !== this.snap.band || matched.length !== prev.length || matched.some((id, i) => id !== prev[i])) {
      this.set({ matched, band });
    }

    if (group[0]?.id !== me.id || group.length < this.cfg.minPlayers) {
      this.clearStartTimer();
      return;
    }
    if (group.length >= this.cfg.maxPlayers) {
      this.clearStartTimer();
      void this.startRace();
      return;
    }
    if (this.startTimer) return;
    this.startTimer = setTimeout(() => {
      this.startTimer = null;
      const current = this.lobbyGroup();
      if (
        this.snap.phase === "lobby" &&
        current[0]?.id === this.snap.me?.id &&
        current.length >= this.cfg.minPlayers
      ) {
        void this.startRace();
      }
    }, this.cfg.lobbyGraceMs);
  }

  private clearStartTimer(): void {
    if (this.startTimer) clearTimeout(this.startTimer);
    this.startTimer = null;
  }

  private clearLobbyTick(): void {
    if (this.lobbyTick) clearInterval(this.lobbyTick);
    this.lobbyTick = null;
  }

  private async startRace(): Promise<void> {
    const lobby = this.lobby;
    if (!lobby || this.starting) return;
    const group = this.lobbyGroup();
    if (group.length < this.cfg.minPlayers) return;
    this.starting = true;
    const session = this.session;
    const start: RaceStart = {
      raceId: this.newId(),
      text: this.pickText(),
      countdownMs: this.cfg.countdownMs,
      players: group.slice(0, this.cfg.maxPlayers).map(toRacePlayer),
    };
    try {
      await lobby.send("race:start", start);
    } catch {
      // If the broadcast didn't go out nobody else will show up; the race
      // simply ends via the no-show rule instead of hanging the lobby.
    }
    if (session !== this.session) return;
    this.enterRace(start);
  }

  private onLobbyBroadcast(session: number, event: string, payload: unknown): void {
    const me = this.snap.me;
    if (session !== this.session || this.snap.phase !== "lobby" || !me || event !== "race:start") return;
    const start = parseStart(payload, me.id, this.cfg);
    if (start) this.enterRace(start);
  }

  // ── race ───────────────────────────────────────────────────────────────

  private enterRace(start: RaceStart): void {
    const me = this.snap.me;
    if (!me || this.snap.phase !== "lobby") return;
    const session = this.session;
    this.clearStartTimer();
    this.clearLobbyTick();
    this.starting = false;

    const startAt = this.now() + start.countdownMs;
    this.seenOnRace = new Set();
    this.set({
      phase: "countdown",
      waiting: [],
      matched: [],
      band: 0,
      race: { id: start.raceId, text: start.text, players: start.players, startAt },
      progress: {},
      left: [],
      standings: [],
      error: null,
    });

    // Hand the lobby back so the players who didn't make this race can form the next one.
    const lobby = this.lobby;
    this.lobby = null;
    if (lobby) void lobby.untrack().then(() => lobby.leave()).catch(() => {});

    // Timers are scheduled up front, off the shared countdown, so a slow
    // channel join can't delay "go".
    this.later(() => this.go(session), start.countdownMs);
    this.later(() => this.markNoShows(session), start.countdownMs + this.cfg.noShowMs);
    this.later(() => this.finishRace(session), start.countdownMs + this.cfg.hardCapMs);

    void this.transport
      .join(this.cfg.raceTopicPrefix + start.raceId, {
        presenceKey: me.id,
        events: ["progress"],
        onBroadcast: (event, payload) => this.onRaceBroadcast(session, event, payload),
        onPresence: (entries) => this.onRacePresence(session, entries),
        onClosed: () => this.onRaceClosed(session),
        onReconnected: () => this.onRaceReconnected(session),
      })
      .then(async (channel) => {
        if (session !== this.session) {
          void channel.leave().catch(() => {});
          return;
        }
        this.raceChannel = channel;
        await channel.track({ id: me.id });
        if (this.pendingProgress) this.flushProgress();
      })
      .catch(() => {
        if (session === this.session) this.set({ error: "Lost connection while joining the race." });
      });
  }

  private go(session: number): void {
    if (session === this.session && this.snap.phase === "countdown") this.set({ phase: "racing" });
  }

  private onRacePresence(session: number, entries: PresenceEntry[]): void {
    if (session !== this.session || !this.snap.race) return;
    const present = new Set(entries.map((e) => e.key));
    const left = new Set(this.snap.left);
    for (const id of this.seenOnRace) {
      if (!present.has(id) && id !== this.snap.me?.id) left.add(id);
    }
    for (const id of present) {
      this.seenOnRace.add(id);
      left.delete(id);
    }
    if (left.size !== this.snap.left.length) this.set({ left: [...left] });
    this.checkEnd();
  }

  private markNoShows(session: number): void {
    const race = this.snap.race;
    if (session !== this.session || !race || this.snap.phase === "finished") return;
    const left = new Set(this.snap.left);
    for (const p of race.players) {
      if (p.id !== this.snap.me?.id && !this.seenOnRace.has(p.id) && !this.snap.progress[p.id]) left.add(p.id);
    }
    if (left.size !== this.snap.left.length) this.set({ left: [...left] });
    this.checkEnd();
  }

  private onRaceBroadcast(session: number, event: string, payload: unknown): void {
    const race = this.snap.race;
    if (session !== this.session || !race || event !== "progress" || this.snap.phase === "finished") return;
    const progress = parseProgress(payload, race.players, race.text.length, this.cfg);
    if (!progress || progress.id === this.snap.me?.id) return;

    this.seenOnRace.add(progress.id);
    // A finished racer's result is final — late duplicates must not rewrite it.
    if (this.snap.progress[progress.id]?.finished) return;
    this.set({
      progress: { ...this.snap.progress, [progress.id]: progress },
      left: this.snap.left.filter((id) => id !== progress.id),
    });
    if (progress.finished) this.startFinishWindow(session);
    this.checkEnd();
  }

  /** Called by the typing UI on every keystroke. Own state updates
   * instantly; the network send is throttled. */
  reportProgress(raw: RaceProgress): void {
    const { me, race } = this.snap;
    if (!me || !race || this.snap.phase !== "racing" || raw.id !== me.id) return;
    if (this.snap.progress[me.id]?.finished) return;
    // Own numbers go through the same clamp as everyone else's — otherwise
    // each client would rank itself on unclamped values and the others on
    // clamped ones, and two clients could disagree about the standings.
    const progress = parseProgress(raw, race.players, race.text.length, this.cfg);
    if (!progress) return;

    this.set({ progress: { ...this.snap.progress, [me.id]: progress } });
    this.pendingProgress = progress;

    if (progress.finished) {
      this.flushProgress();
      // A few repeats are cheap insurance against one dropped message deciding the standings.
      this.later(() => this.resendOwn(), 400);
      this.later(() => this.resendOwn(), 1200);
      this.startFinishWindow(this.session);
    } else {
      const wait = this.cfg.progressIntervalMs - (this.now() - this.lastSent);
      if (wait <= 0) this.flushProgress();
      else if (!this.trailingSend) {
        this.trailingSend = this.later(() => {
          this.trailingSend = null;
          this.flushProgress();
        }, wait);
      }
    }
    this.checkEnd();
  }

  private flushProgress(): void {
    const channel = this.raceChannel;
    const progress = this.pendingProgress;
    if (!channel || !progress) return;
    this.pendingProgress = null;
    this.lastSent = this.now();
    void channel.send("progress", progress).catch(() => {});
  }

  private resendOwn(): void {
    const me = this.snap.me;
    const own = me ? this.snap.progress[me.id] : null;
    if (own && this.raceChannel) void this.raceChannel.send("progress", own).catch(() => {});
  }

  private startFinishWindow(session: number): void {
    if (this.finishTimer || session !== this.session) return;
    this.finishTimer = this.later(() => this.finishRace(session), this.cfg.finishWindowMs);
  }

  private checkEnd(): void {
    const race = this.snap.race;
    if (!race || this.snap.phase !== "racing") return;
    if (everyoneDone(race.players, this.snap.progress, this.snap.left)) this.finishRace(this.session);
  }

  private finishRace(session: number): void {
    const { race, me } = this.snap;
    if (session !== this.session || !race || !me || this.snap.phase === "finished") return;

    const standings = computeStandings(race.players, this.snap.progress, this.snap.left);
    this.set({ phase: "finished", standings });

    if (this.trailingSend) clearTimeout(this.trailingSend);
    this.trailingSend = null;
    this.clearStartTimer();
    // Keep the channel open briefly so our final progress message still reaches the others.
    const channel = this.raceChannel;
    this.raceChannel = null;
    // Plain setTimeout, not this.later(): a quick "Race again" runs cleanup(),
    // which clears every tracked timer and would leave this channel open forever.
    if (channel) setTimeout(() => void channel.leave().catch(() => {}), 1500);

    const outcome = this.outcomeFor(race, me, standings, false);
    if (outcome) for (const l of this.finishListeners) l(outcome);
  }

  /** The record of this race for the player (history, XP, rating), or null
   * when it doesn't count because no opponent actually typed. `quit` marks a
   * mid-race forfeit, which is always recorded as last place. */
  private outcomeFor(race: ActiveRace, me: RacePlayer, standings: Standing[], quit: boolean): RaceOutcome | null {
    const mine = standings.find((s) => s.id === me.id);
    if (!mine || !raceWasCounted(standings, me.id)) return null;
    const ratings: Record<string, PlayerRating> = {};
    for (const p of race.players) ratings[p.id] = { rating: p.rating, games: p.games };
    return {
      raceId: race.id,
      placement: quit ? race.players.length : mine.placement,
      playerCount: race.players.length,
      finished: mine.finished,
      wpm: mine.wpm,
      accuracy: mine.accuracy,
      netWpm: Math.round((mine.wpm * mine.accuracy) / 100),
      finishMs: mine.finishMs,
      standings,
      forfeit: quit,
      rating: { rating: me.rating, games: me.games },
      opponents: opponentsFromStandings(me.id, standings, ratings),
    };
  }

  // Each channel only gets to complain about its own phase. The lobby channel
  // is closed on purpose when a race starts, so a late "closed" from it must
  // never be read as the race connection dropping.
  private onLobbyClosed(session: number): void {
    if (session !== this.session) return;
    if (this.snap.phase === "lobby" || this.snap.phase === "connecting") {
      this.cleanup();
      this.set({ ...IDLE, error: "Connection lost. Please try again." });
    }
  }

  private onRaceClosed(session: number): void {
    if (session !== this.session) return;
    if (this.snap.phase === "countdown" || this.snap.phase === "racing") {
      this.set({ error: RACE_CONNECTION_LOST });
    }
  }

  private onRaceReconnected(session: number): void {
    if (session !== this.session) return;
    const me = this.snap.me;
    // Presence is per-connection: announce ourselves again and re-send our latest numbers.
    if (me && this.raceChannel) void this.raceChannel.track({ id: me.id }).catch(() => {});
    if (this.snap.error === RACE_CONNECTION_LOST) this.set({ error: null });
    this.resendOwn();
  }

  private cleanup(): void {
    this.clearStartTimer();
    this.clearLobbyTick();
    if (this.finishTimer) clearTimeout(this.finishTimer);
    this.finishTimer = null;
    if (this.trailingSend) clearTimeout(this.trailingSend);
    this.trailingSend = null;
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();

    const lobby = this.lobby;
    const race = this.raceChannel;
    this.lobby = null;
    this.raceChannel = null;
    this.pendingProgress = null;
    this.starting = false;
    this.seenOnRace = new Set();
    if (lobby) void lobby.untrack().then(() => lobby.leave()).catch(() => {});
    if (race) void race.leave().catch(() => {});
  }
}
