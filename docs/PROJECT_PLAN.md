# TypeGenius — Requirements, Status & Roadmap

Source: full audit of the legacy `type_genius` codebase (single-file
`index.html` + orphaned `app.js`/`core_check.js` + `typegenius-auth.js` +
changelog/audit history), plus the client-facing feature roadmap agreed for
the international rebuild.

## 0. Why this rebuild exists

The original app was a single ~190KB `index.html` with all CSS and all
JavaScript inline, a hand-rolled hash router, global mutable state, and
every "page" as a string-returning function injected via `innerHTML`. Two
files (`app.js`, `core_check.js`) were orphaned copies of the same logic
that had already drifted out of sync with the live inline code. There was
no build tooling, no component boundaries, no real backend — Firebase was
configured with placeholder credentials and the leaderboard was hardcoded
mock data. This rebuild moved the app to **Next.js (App Router, TypeScript)**
with **Supabase (Postgres + Auth + RLS)** as the backend, replacing the
monolith with a proper component/route structure and a real multi-user
database, built to a standard that scales past a single-market audience.

## 1. Current status (accurate as of this rebuild)

Every core feature listed in section 2 below is built and works fully
signed out — nothing is a placeholder route. On top of that, **accounts now
exist**: Supabase Auth (email/password) is wired end to end, and every
guest data type syncs to the account in the background and merges back down
on sign-in from a second device. Concretely, live today:

- Typing Test Engine (Timed Text 30s–10min + Word Mode), Benchmark Mode,
  Practice drills, structured Lessons, Custom Tests (full CRUD), Dashboard
  (WPM trend, keyboard heatmap, streaks, XP, achievements, daily
  challenge), Certificates (client-side PDF + code verification), History
  (filter + CSV export), a personal Leaderboard (since extended to the public
  global/per-country boards — see 2.7), Settings, and 4 of the 21
  catalogued arcade games (Word Rush, Letter Rain, Math Sprint, Memory
  Matrix — the rest are honestly labeled "coming soon", never a dead link).
- Accounts: email/password sign-up/sign-in, password reset, a session-
  refresh proxy (`src/proxy.ts`), and an Account section on Settings.
  Google sign-in is built (the button renders) but stays disabled until the
  production domain is connected — Google OAuth needs a real redirect URI
  registered first, which happens right after the domain purchase.
- Sync: results, custom tests, certificates, game stats, and profile
  settings all push to Supabase in the background when signed in and merge
  back down on every sign-in, so a second device catches up automatically.
  Certificates issued while signed in are verifiable by code from **any**
  device, not just the one that issued them.
- Account-Wide XP & Level System: a shared level table (`src/lib/xp`) plus
  every scoring event — a completed typing test, an arcade game play —
  routes through one central XP service instead of the dashboard computing
  numbers ad hoc. Signed-in XP/streak live in `profiles.xp`/`streak_count`,
  written only through two `security definer` Postgres functions
  (`increment_profile_xp`, `record_practice_activity` —
  `0005_xp_streak_functions.sql`) so a client can never inflate its own
  total. The Dashboard shows a Level card (title + progress bar to the next
  level) alongside the existing XP/streak stats; guests still get the same
  numbers computed locally, same as before accounts existed.
- User Dashboard shell: `/dashboard` is now a full app shell (sidebar +
  topbar, `components/dashboard/user-shell.tsx`), the same pattern as the
  `/admin` panel (`components/admin/admin-shell.tsx`) rather than another
  page inside the marketing site's header/footer. The sidebar links to
  every live feature (Typing Test, Practice, Lessons, Benchmark, Custom
  Tests, History, Certificates, Leaderboard, Games, Settings) plus a
  Roadmap page listing everything in section 5 below as non-clickable
  "Soon" cards — the roadmap list itself now lives in one shared place
  (`src/lib/roadmap.ts`) so `/admin/roadmap` and `/dashboard/roadmap` can
  never show a different plan. It works fully signed out (guest mode is
  never gated) and now the actual sign-in/sign-up/email-confirmation
  destination for every non-admin account — previously they landed on the
  homepage. The Overview page itself is the same Level/XP/streak/trend/
  heatmap/achievements content the old `/dashboard` page had, just
  reskinned onto the new shell's `ud-*` CSS classes
  (`src/app/dashboard/dashboard.css`) instead of the marketing site's
  card styles. UI-first: every linked page already fully works; only the
  Roadmap page's cards are UI-only placeholders for what's not built yet.
- Anti-Cheat & Leaderboard Integrity (Phase 2, item 8): every typing and
  race result is checked on the server against a keystroke-timing proof and
  only *verified* results can rank (`0010_anticheat.sql`, see section 5).
- Smart Practice (Phase 2, item 9): an adaptive drilling engine that finds
  your weak keys, letter pairs and words and builds drills from them, at
  `/smart-practice` (`0011_typing_stats.sql` syncs the profile across
  devices; see section 5).
- What's explicitly *not* built yet: the Per-Game Level
  Progression and Advanced Test Customization items below, 17 of the 21
  arcade games, classroom/exam features, and everything else in the
  roadmap below.

Guest mode is the permanent default, not a temporary phase — signing in is
strictly additive.

## 2. Functional requirements (parity target, sourced from the legacy app)

### 2.1 Typing Test Engine
- Timed tests: 30 sec, 1, 2, 3, 5, 10 minute durations.
- Word Mode (fixed word count instead of timer).
- Live stats while typing: WPM, accuracy, net WPM, elapsed/remaining time.
- Passage library (rotating practice texts) plus support for custom text.
- Per-character correctness highlighting, error tracking (for the keyboard heatmap).
- Result screen: WPM, accuracy, net WPM, duration, error count, date.
- Certificate eligibility check (>=40 WPM) surfaced immediately on the result screen.

### 2.2 Benchmark Mode
- Dedicated fixed 2-minute benchmark, tracked separately from regular test history for trend comparison.

### 2.3 Custom Typing Tests
- Full CRUD: create, edit, delete, play a user's own practice texts (title + body, min length validation).
- Persisted locally always; synced to Supabase per-user when signed in.

### 2.4 Practice / Lessons
- Structured practice drills separate from full tests, plus an ordered 8-lesson curriculum with completion tracking.

### 2.5 Arcade Games
Confirmed, actually-implemented engines (per `GAMES_AUDIT_v4.1.txt` — treat `GAMES_CATALOG.txt`'s 59-item list as an aspirational backlog, not a build target):
Word Rush, Typing Grand Prix, Zombie Typist, Type Invaders, Word Snake, Typing Fishing, Memory Matrix, Math Sprint, Laser Precision, Word Bomb, Letter Rain, Word Defender, Typing Chef, Space Miner, Treasure Type, Code Breaker, Word Ninja, Typing Tower, Spell Duel, Typing Pong, Air Traffic (21 total; 4 built so far).
- Each game: its own scoring/lives/combo logic, category + difficulty + skill-focus metadata, per-user personal-best/play-count/last-score persistence (synced when signed in), search + category filters in the arcade list, centralized timer/interval/listener cleanup on exit.

### 2.6 Student Dashboard & Analytics
- WPM trend over time (chart).
- Keyboard error heatmap (which keys/letters cause the most mistakes).
- Streaks (consecutive practice days), XP, achievements/milestones, daily challenge with completion state.

### 2.7 Leaderboard
- Public, opt-in leaderboards at `/leaderboard` and `/dashboard/leaderboard` (Phase 2 item 7, built — see section 5). Two boards: **Typing speed** (each player's best net WPM; All-time / Monthly = last 30 days / Weekly = last 7 days) and **Race rating** (all-time Elo from live races), each worldwide or filtered to one country, with a "your rank" card that shows your place even when you're outside the top 100.
- Nobody appears until they press "Join the leaderboard" and choose a **public nickname + country**; the account's real name, email and avatar are never published, and "Leave leaderboard" hides the player again immediately.
- The page also keeps the original **personal bests** list (your own top runs, from this device / synced account) underneath, which is all a guest sees of their own data.

### 2.8 Certificates
- Threshold: 40+ WPM on a completed test unlocks eligibility.
- One certificate per qualifying result (real DB unique constraint on `(user_id, result_id)` — no racy query-then-write).
- Certificate record: name, wpm, accuracy, net, duration, mode, result date, issued date, certificate code, threshold.
- Client-side PDF generation (jsPDF) matching the certificate design (navy/blue/gold, watermark, seal, signature lines).
- Public certificate verification page (`/verify`) — checks this device first, then Supabase by code for anything synced.

### 2.9 History
- Full result history list, CSV export.

### 2.10 Authentication
- Email/password via Supabase Auth — **live**.
- Google sign-in — built, disabled pending the domain purchase (needs a real redirect URI in Google Cloud Console + Supabase Auth).
- Signed-out/guest mode always available, with sign-in adding cross-device sync on top rather than gating anything.

### 2.11 Settings
- Light/dark theme, high-contrast mode, typing-text font-size control, typing-hints toggle, arcade sound toggle — all synced to `profiles` when signed in.

### 2.12 PWA
- Web app manifest, service worker for offline app-shell caching, installable.

### 2.13 SEO
- Server-rendered landing page, FAQ page, meta tags, JSON-LD (`WebApplication` + `FAQPage`), canonical URLs, sitemap.

## 3. Non-functional / technical requirements

- **Framework:** Next.js (App Router) + TypeScript.
- **Backend/DB:** Supabase (Postgres), Row Level Security policies — users see only their own results/certificates/custom tests/game stats; certificates are publicly readable by design, and the leaderboards are exposed only through opt-in `security definer` functions (`0009`) that return a nickname, country and score — never a raw `results` row or an account id.
- **Styling:** Tailwind CSS v4 alongside the legacy app's ported CSS-variable design tokens (`--bg`, `--brand`, `--good`, `--bad`, etc.) so the visual identity carries forward.
- **State management:** React state/context/hooks per component tree — no global mutable state object, no inline `onclick` string handlers.
- **Code organization:** feature-based folders (`app/`, `components/`, `lib/supabase`, `lib/storage`, `types.ts`) — one concern per file.
- **Testing:** `next build` must pass as a hard gate at the end of every phase; Playwright smoke coverage is planned for Phase 3 below.
- **Deployment target:** Vercel (native Next.js hosting) + Supabase cloud project.

## 4. Data model (Supabase / Postgres)

Defined in `supabase/migrations/`, applied in order — never edit a migration once it's deployed; every schema change gets a new numbered file.

- **`0001_init.sql`** — `profiles`, `results`, `custom_tests`, `certificates`, `game_stats`, plus the original `leaderboard` view (dropped again by `0009`) and the `handle_new_user()` trigger that auto-creates a profile row on signup.
- **`0002_profile_typing_hints.sql`** — adds `profiles.typing_hints` (missed in 0001) and `certificates.holder_name` (so a certificate issued on one device still shows the right name on another).
- **`0003_admin_role.sql`** — adds `profiles.role`, locks it (and the column-level UPDATE grant on `profiles` generally) down to a fixed allowlist so a signed-in user can only ever update their own display/settings columns, never `role`/`xp`/`streak_count` directly.
- **`0004_grants.sql`** — fixes missing base table-level GRANTs that RLS policies alone don't provide (`authenticated`/`anon` couldn't reach several tables at all until this ran).
- **`0005_xp_streak_functions.sql`** — `increment_profile_xp()` and `record_practice_activity()`, the only sanctioned way to move `profiles.xp`/`streak_count`/`last_practiced_at` from client code (both `security definer`, both scoped to `auth.uid()` internally — see src/lib/xp for the formula/level table these numbers feed). **Not yet run in Supabase — run this one in the SQL Editor same as the others before the Account-Wide XP & Level System takes effect for signed-in users.**
- **`0006_game_levels.sql`** — adds `game_stats.unlocked_level` (per-game level progression, item 3). Run in the SQL Editor to sync it across devices.
- **`0007_race_results.sql`** — `race_results`: each signed-in player's own finished live race (item 5), deliberately separate from `results` so self-reported race speeds can't reach the leaderboard or certificates.
- **`0008_race_ratings.sql`** — `race_ratings` (one rating row per player, select-own), `race_rating_events` (one row per race per player so a retried call can't apply twice) and `apply_race_rating()`, the only way a rating changes (item 6). Not dependent on 0007.
- **`0009_leaderboards.sql`** — the public leaderboards (item 7). Adds `profiles.leaderboard_opt_in` / `leaderboard_name` / `country` (changed only through `set_leaderboard_profile()`, which validates the nickname and country — they are deliberately *not* in the column-level UPDATE allowlist from 0003), the internal `leaderboard_ranked()` and the public `get_leaderboard()`, `get_my_leaderboard_rank()` and `get_leaderboard_countries()`. It also **closes two privacy holes from 0001/0004**: the "leaderboard rows are publicly readable" policy that let anyone with the anon key read every raw `results` row (and anon's SELECT on `results`), and the old `leaderboard` view that published every user's real display name and avatar with no consent. Requires `0008`; safe to re-run.
- **`0010_anticheat.sql`** — anti-cheat (item 8). Adds `verified`, `flags`, `proof_hash` and `received_at` to `results` and `race_results` (unique partial indexes on `proof_hash`), **revokes** client INSERT / UPDATE / DELETE on both, and adds `proof_metrics()` (replays a keystroke proof), `proof_rhythm_flags()`, `verify_typing_claim()`, `verify_race_claim()`, `submit_results(jsonb)` and `submit_race_result(...)` — the only way a result is stored, each with hourly rate limits. Replaces `leaderboard_ranked()` so only verified speed results rank, and `apply_race_rating()` so a rating gain needs a verified race. Requires `0007`, `0008` and `0009` (it checks and stops with a clear message if they are missing); safe to re-run.
- **`0011_typing_stats.sql`** — Smart Practice (item 9). `typing_stats` (one JSON row of counters per student, select-own; every other privilege revoked) and `save_typing_stats(jsonb)`, the only way it changes (`security definer`, reads `auth.uid()`, keeps only the four known fields, 100 kB cap). Independent of 0007–0010; safe to re-run.

`src/lib/types.ts` mirrors this schema in TypeScript — keep both in sync on every future migration.

## 5. Roadmap

Five phases, ordered by dependency — later phases build on accounts and the shared progression system from Phase 1.

### Phase 1 — Foundation (in progress)
Highest priority: every later phase depends on real accounts and a shared progression system existing first.
1. **User Accounts & Cross-Device Sync — done except Google.** Email/password auth, session-refresh proxy, password reset, account settings, and background sync for every guest data type. Google sign-in activates once the domain is connected.
2. **Account-Wide XP & Level System — built, pending one SQL migration.** `src/lib/xp` is now the single source of truth: a 20-level table (`levels.ts`) plus the shared XP formulas (`service.ts`) for both typing tests and arcade games. `lib/supabase/sync.ts`'s `pushResult()`/`pushGameStat()` are the only two places that actually award XP, via `increment_profile_xp()`/`record_practice_activity()` (`0005_xp_streak_functions.sql`) — nothing computes an XP number ad hoc anymore. The Dashboard shows a Level card (title, progress bar to the next level) driven by the authoritative `profiles.xp`/`streak_count` once signed in (`use-profile-xp.ts`), with a one-time backfill so pre-existing local guest history doesn't disappear on sign-up. **Run `0005_xp_streak_functions.sql` in the Supabase SQL Editor to activate this for signed-in users** — until then the RPC calls fail silently (fire-and-forget, so nothing breaks, XP just won't move).
3. **Per-Game Level Progression — built, pending the same kind of migration as item 2.** `src/lib/games/levels.ts` sets one shared `GAME_LEVEL_COUNT` (10) for every implemented game. `components/games/game-level-map.tsx` is the level grid (locked/unlocked tiles); `components/games/game-with-levels.tsx` gates each game behind it — both dynamic game routes (`app/(site)/games/[key]`, `app/dashboard/games/[key]`) render through it instead of the game directly. Unlocking is completion-based, not score-gated (finishing a play at your current frontier level unlocks the next one, capped at 10) — deliberately uniform across four very different scoring systems rather than a hand-tuned pass bar per game; true difficulty scaling per level (speed/complexity ramping) is a fast-follow, not part of this pass. Progress is the same `game_stats` row as everything else (`unlocked_level` column, `0006_game_levels.sql`), synced the same way as `best_score`. **Run `0006_game_levels.sql` in the Supabase SQL Editor** (same place as `0005`) to activate cross-device sync for it — local guest progress works immediately either way.
4. **Advanced Test Customization & Analytics** — partially built (mode/duration/word-count and the error heatmap already exist). Still needed: additional modes (quote, punctuation-numbers, fully custom text is already possible via Custom Tests), a personal-best history graph beyond the current trend line.

### Phase 2 — Competitive Layer (complete)
5. **Live Multiplayer Typing Races — built, pending one SQL migration.** Serverless on Supabase Realtime (Broadcast + Presence), so there is no game server to host: players join one shared lobby channel, every client sorts the same Presence list to agree on a leader (earliest joiner), the leader broadcasts `race:start` (text + up to 5 players) after a short grace period, and each racer then streams their own progress on a per-race channel while every client ranks the same messages. Quick Race lobby only, guests (nickname) and signed-in users. `src/lib/races` holds the protocol (`client.ts`), pure rules (`engine.ts`, `typer.ts`), and two interchangeable transports (`supabase-transport.ts`, plus a same-browser `local-transport.ts` used when Supabase isn't configured or `NEXT_PUBLIC_RACE_TRANSPORT=local`). UI is `components/races/*` at `/races` and `/dashboard/races`. `0007_race_results.sql` stores each signed-in player's own result (kept out of `results` on purpose so self-reported race speeds can't reach the leaderboard or certificates). Item 8 now checks each race result against its keystroke proof before it is stored (see below). Private rooms and bot opponents were deliberately left out of this step.
6. **Skill-Based Race Matchmaking (ELO-style) — built, pending one SQL migration.** Everyone has a rating (start 1000, floor 100, ceiling 3000): guests on-device (`tg_guest_race_rating_v1`), signed-in players on their account (`race_ratings`, kept in sync by `useRaceRating`). The rating is Elo generalised to 2–5 players (`src/lib/races/rating.ts`): each race is scored as a set of duels — beat an opponent 1, draw 0.5, lose 0 — and the change is K × the average of (result − expected), with K 40 for the first 10 races ("provisional") and 24 after. Only opponents who actually typed count; finishing beats not finishing, two finishers are ordered by time, two players who both ran out of time draw, and **leaving after GO is a forfeit** scored as a loss against everyone (an opponent's disconnect is deliberately *not* a free win, because each browser infers "left" from its own Presence view). Matching is still serverless (`matchmaking.ts`): every waiting player publishes `{rating, games}` with Presence, every client runs the same grouping over the same list, and each group's longest-waiting member leads it. Two players can race when their rating gap fits inside **both** their search bands; a band starts at ±150 and widens by 75 every 4 s until after 30 s anyone matches (so a small player base never strands anybody), and groups require every *pair* to fit, not just the anchor. One queue, every counted race is rated. `0008_race_ratings.sql` adds `race_ratings` (select-own) + `race_rating_events` (idempotency) + `apply_race_rating()` — the only way a rating changes, `security definer`, using the stored rating rather than a browser-supplied one — and its maths mirrors `rating.ts` exactly (verified against 400 random races). **Run `0008_race_ratings.sql` in the Supabase SQL Editor** to sync signed-in ratings across devices; until then signed-in players keep a device-local rating and the UI says so. A guest's device rating is intentionally *not* copied into a new account (it's editable localStorage) — signing up starts at 1000. Item 8 now requires a verified race before a rating gain is accepted; the opponents' ratings in a race are still browser-reported.
7. **Leaderboards — Global & Per-Country — built, pending one SQL migration.** Opt-in and consent-first: a signed-in player presses "Join the leaderboard" and picks a public nickname (2–20 characters, no markup or invisible/direction-changing characters, staff-sounding names like "admin" reserved) and a country (ISO 3166-1, 245 entries in `src/lib/leaderboard/countries.ts`, mirrored in SQL); only those and the scores are ever public. Everything is read through `security definer` functions, so no client can read another account's rows. **Typing speed** board = each player's best *net* WPM among runs of 15+ seconds with 90%+ accuracy and net WPM ≤ 250 (future-dated runs ignored), one entry per player, ties broken by accuracy and shown with the same rank. **Race rating** board = Elo rating from `race_ratings` for players with 5+ rated races. Periods (speed board only): All-time, Monthly (rolling 30 days), Weekly (rolling 7 days) — rolling windows rather than calendar ones so a board is never empty on a Monday morning. Region: Worldwide, "My country", or any country that has ranked players (the picker only lists those, with counts). The page returns the top 100 (shown 25 at a time) plus the viewer's own rank wherever it falls. Code: `src/lib/leaderboard/*` (types, `api.ts` RPC wrappers that never throw, `hooks.ts`, `nickname.ts`, `countries.ts`) and `src/components/leaderboard/*` (`leaderboard-client.tsx`, `board-table.tsx`, `join-panel.tsx`, `personal-bests.tsx`). **Run `0009_leaderboards.sql` in the Supabase SQL Editor** (after 0007 and 0008) — until then the boards show a friendly "isn't available" message and joining is disabled, nothing else breaks. Item 8 adds the proof check: only verified tests reach the speed board (the sanity filters above still apply on top). No nickname moderation tooling yet (an admin can edit `profiles.leaderboard_name` / clear `leaderboard_opt_in` in the Supabase dashboard).
8. **Anti-Cheat & Leaderboard Integrity — built, pending one SQL migration (0010).** While you type, `ProofRecorder` (`src/lib/anticheat/proof.ts`) logs one 16-bit event per change of the input — the gap since the previous change (ms, capped at 16 383) and a kind (correct letter, wrong letter, delete, bulk change) — never *which* key. At most 30 000 events travel with the result as a compact base64 "proof" (`v1:…`). The server (`0010_anticheat.sql`) replays it: `submit_results()` and `submit_race_result()` recompute the typed letters, accuracy, duration and WPM from the proof and compare them with what the browser claimed, and run a rhythm check. A result is **verified** (eligible for rankings), **unverified** (saved to the player's own history and stats, never ranked) or **rejected** (impossible claim or rate limit — not stored, kept on the device). Reasons are plain flags, shown in the UI via `src/lib/anticheat/verdict.ts`: `no_proof`, `bad_proof`, `too_short` (under 25 typed letters in a test / 20 in a race), `pasted`, `machine_timing` (many gaps under 12 ms, or an unnaturally even rhythm), `inhuman_burst` (over 44 letters in 2 s), `duration_mismatch`, `speed_mismatch`, `accuracy_mismatch`, `replayed_proof` (the same proof can't back two results — unique `proof_hash`), `custom_text` (custom tests and Practice / Smart Practice drills are never ranked), plus the rejections `invalid`, `id_taken` and `rate_limited` (400 test results, 60 race results and 40 rated races per hour). Direct INSERT / UPDATE / DELETE on `results` and `race_results` is revoked, so these functions are the only way in; `leaderboard_ranked()` counts only verified rows, and `apply_race_rating()` refuses a rating *gain* from an unverified race. Client side, `proof-store.ts` keeps each proof in localStorage until the server has accepted its result (so a result that syncs later — offline, or a guest signing in — is still verified), `sync.ts` routes every result through `submitResults()`, the result screens say plainly whether a run counts and why not, and `/admin/results` shows a Ranked column. **Run `0010_anticheat.sql` in the Supabase SQL Editor** (after 0007, 0008 and 0009 — it stops with a clear message otherwise); until then results are saved the old, unchecked way and nothing breaks. Honest limits: this raises the bar, it is not proof of a human — a script that synthesises a human-looking rhythm can still pass; opponents' ratings in a race are still browser-reported; certificates are not covered by the proof (a certificate row can still carry arbitrary numbers); and `increment_profile_xp()` still accepts an arbitrary amount. Those are the next hardening steps if abuse appears.
9. **Adaptive Drilling Engine ("Smart Practice") — built, one optional SQL migration (0011).** The typing test feeds a `StatsCollector` (`src/lib/drills/stats.ts`) that counts, per **key**, per **letter pair** (only when the finger was already in place: the previous letter was typed right) and per **whole word**, how often it was typed, how often it was missed and how long it took (letter-to-letter gaps of 2 s or less; whole words are timed first → last letter). Only counters are kept — never the typed text. They live in localStorage (`tg_drill_stats_v1`) and, signed in, on the account (`typing_stats`, `0011_typing_stats.sql`) so they follow the student between devices; merging two copies keeps, per entry, the one that has seen it more often. Old typing fades (an entry is halved once it passes 400 / 80 / 40 attempts for keys / pairs / words) and tables are capped (150 / 700 / 500 entries). `analyze.ts` ranks weak spots against the student's **own** baseline, not a fixed "good typist" number: a Bayesian-shrunk error rate (so 2 misses in 3 tries isn't "your worst key") plus a slowness term against the student's own average letter speed; minimum 12 / 5 / 3 attempts for keys / pairs / words, and a profile is "ready" after 150 key presses. `generate.ts` builds a drill of everyday words (`words.ts`): weak keys and pairs pull in the words that contain them most often, weak words come back a few times (capped at 3), digit / punctuation weak spots become numeric / decorated tokens, the worst weak spot gets proportionally more of the drill, and 15 % of an all-round drill probes letters and common pairs the profile knows too little about (q, x, z and j hardly ever appear in ordinary text). Before there is enough data — or when nothing stands out — the drill is a warm-up covering the letters not yet judged. **Smart Practice** (`/smart-practice`, `/dashboard/smart-practice`, in the Practice menu and linked from the Practice page) shows the profile, the three weak-spot lists with the reason (accuracy / speed / both), a drill builder (All-round · Weak keys · Letter pairs · Weak words; 20 / 36 / 60 words), "Next drill" after each run and a "Forget my practice data" reset. Drills are custom texts: saved to history, never ranked. **Run `0011_typing_stats.sql` in the Supabase SQL Editor** to sync the profile across devices; it is independent of 0007–0010, and without it Smart Practice works fully on the current device. Known limits: two devices that both practise offline can each lose a few sessions of the other when they meet, and a reset on one device is undone by another device that still has its copy.

**Phase 2 is complete** (items 5–9).

### Phase 3 — Credibility & Institutional Features
10. Verifiable Certificates (device+account verification already live — this phase extends it further). 11. Classroom/Teacher Mode. 12. Exam-Simulation Mode. 13. Code-Typing Mode.

### Phase 4 — International Growth
14. Multi-Language Typing Tests. 15. International SEO Infrastructure. 16. Embeddable Widget/API. 17. Shareable Result Cards.

### Phase 5 — Retention & Engagement Polish
18. Streaks & Daily Challenges (basic version already live on the dashboard — this phase deepens it). 19. Teams/Clans. 20. Tournaments & Brackets. 21. Virtual Currency & Cosmetic Unlocks. 22. Achievements & Badges (basic version already live).

Chess and any other non-typing game concepts are explicitly out of scope — see the arcade catalog in section 2.5 for the confirmed game list.
