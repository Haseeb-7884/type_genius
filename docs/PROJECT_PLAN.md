# TypeGenius Rebuild — Requirements & Phase Plan

Generated: 2026-08-22
Source: full audit of the legacy `type_genius` codebase (single-file `index.html` + orphaned `app.js`/`core_check.js` + `typegenius-auth.js` + changelog/audit history).

## 0. Why this rebuild exists

The current app is a single ~190KB `index.html` with all CSS and all JavaScript inline, a hand-rolled hash router, global mutable state, and every "page" as a string-returning function injected via `innerHTML`. Two files (`app.js`, `core_check.js`) are orphaned copies of the same logic that have already drifted out of sync with the live inline code. There is no build tooling, no component boundaries, no real backend — Firebase is configured with placeholder credentials and the leaderboard is hardcoded mock data. This rebuild moves the app to **Next.js (App Router, TypeScript)** with **Supabase (Postgres + Auth + RLS)** as the backend, replacing the monolith with a proper component/route structure and a real multi-user database.

## 1. Functional requirements (parity target, sourced from the legacy app)

### 1.1 Typing Test Engine
- Timed tests: 30 sec, 1, 2, 3, 5, 10 minute durations.
- Word Mode (fixed word count instead of timer).
- Live stats while typing: WPM, accuracy, net WPM, elapsed/remaining time.
- Passage library (rotating practice texts) plus support for custom text.
- Per-character correctness highlighting, error tracking (for the keyboard heatmap).
- Result screen: WPM, accuracy, net WPM, duration, error count, date.
- Certificate eligibility check (>=40 WPM) surfaced immediately on the result screen.

### 1.2 Benchmark Mode
- Dedicated fixed 2-minute benchmark, tracked separately from regular test history for trend comparison.

### 1.3 Custom Typing Tests
- Full CRUD: create, edit, delete, play a user's own practice texts (title + body, min length validation).
- Persisted per-user (Supabase, replacing localStorage-only storage).

### 1.4 Practice / Lessons
- Structured practice drills separate from full tests (legacy "Practice" and "Lessons" nav items).

### 1.5 Arcade Games
Confirmed, actually-implemented engines (per `GAMES_AUDIT_v4.1.txt` — treat `GAMES_CATALOG.txt`'s 59-item list as an aspirational backlog, not a build target):
Word Rush, Typing Grand Prix, Zombie Typist, Type Invaders, Word Snake, Typing Fishing, Memory Matrix, Math Sprint, Laser Precision, Word Bomb, Letter Rain, Word Defender, Typing Chef, Space Miner, Treasure Type, Code Breaker, Word Ninja, Typing Tower, Spell Duel, Typing Pong, Air Traffic (21 total).
- Each game: its own scoring/lives/combo logic, category + difficulty + skill-focus metadata, per-user personal-best/play-count/last-score persistence, search + category filters in the arcade list, centralized timer/interval/listener cleanup on exit.

### 1.6 Student Dashboard & Analytics
- WPM trend over time (chart).
- Keyboard error heatmap (which keys/letters cause the most mistakes).
- Streaks (consecutive practice days), XP, achievements/milestones, daily challenge with completion state.

### 1.7 Leaderboard
- Real, multi-user ranked leaderboard (the legacy version is hardcoded mock data — this must become a genuine query across all users' best scores).

### 1.8 Certificates
- Threshold: 40+ WPM on a completed test unlocks eligibility.
- Requires Google sign-in to issue.
- One certificate per qualifying result (uniqueness constraint — legacy Firestore code faked this with a racy query-then-write; must be a real DB constraint this time).
- Certificate record: name, email, wpm, accuracy, net, duration, mode, result date, issued date, certificate ID, threshold.
- Client-side PDF generation (jsPDF or equivalent) matching the existing certificate design (navy/blue/gold, watermark, seal, signature lines).
- Public certificate verification page (`/verify`) — look up a certificate by ID.

### 1.9 History
- Full result history list, CSV export.

### 1.10 Authentication
- Google sign-in (moving from Firebase Auth to **Supabase Auth**, same Google OAuth provider).
- Signed-out/guest mode still allows taking tests (local-only persistence, as today), with an upgrade path to save to an account.

### 1.11 Settings
- Light/dark theme, high-contrast mode, typing-text font-size control, typing-hints toggle, arcade sound toggle.

### 1.12 PWA
- Web app manifest, service worker for offline app-shell caching, installable.

### 1.13 SEO
- Server-rendered landing page, FAQ page, meta tags, JSON-LD (`WebApplication` + `FAQPage`), canonical URLs, sitemap.

### 1.14 Out of scope for parity (explicitly deferred)
- The "adaptive learning path," "multilingual architecture," and "admin control center" mentioned in `VERSION_v4.0.txt` were never substantively implemented in the audited code — do not treat them as hard requirements; revisit only if requested after Phase 3.

## 2. Non-functional / technical requirements

- **Framework:** Next.js (App Router) + TypeScript, replacing the hash router with real file-based routes.
- **Backend/DB:** Supabase (Postgres), Row Level Security policies mirroring "users see only their own results/certificates; certificates and leaderboard are publicly readable."
- **Styling:** Tailwind CSS, with the legacy app's CSS-variable design tokens (`--bg`, `--brand`, `--good`, `--bad`, etc.) ported over so the visual identity carries forward.
- **State management:** React state/context/hooks per component tree — no single global mutable `window.state` object, no inline `onclick` string handlers.
- **Code organization:** feature-based folders (`app/`, `components/`, `lib/supabase`, `hooks/`, `types/`), one concern per file — directly fixing the "three diverging copies of the same logic" problem found in the audit.
- **Testing:** production build must pass (`next build`) as a hard gate at the end of every phase; Playwright smoke coverage added in Phase 3 to replace the old ad hoc `smoke.py`.
- **Deployment target:** Vercel (native Next.js hosting) + Supabase cloud project.

## 3. Data model (Supabase / Postgres)

- `profiles` — id (auth uid), display_name, avatar_url, theme prefs, streak/xp counters.
- `results` — id, user_id (nullable for guest/local-only), wpm, accuracy, net_wpm, duration, mode, error_map (jsonb), is_benchmark, created_at.
- `custom_tests` — id, user_id, title, body, created_at, updated_at.
- `certificates` — id, user_id, result_id, wpm, accuracy, net_wpm, duration, mode, issued_at, certificate_code, **unique constraint on (user_id, result_id)**.
- `game_stats` — id, user_id, game_key, played_count, best_score, best_combo, total_score, last_score, updated_at, **unique constraint on (user_id, game_key)**.
- Leaderboard is a query/view over `results` + `profiles` (top WPM per user), not a separate write path.

## 4. Phase plan

Three phases. Phase 3 completion = full parity rebuild done.

### Phase 1 — Foundation & Core Typing Test (THIS PHASE)
- Next.js + TypeScript + Tailwind scaffold with the target folder structure.
- Supabase project schema (SQL migration) + typed client (browser + server) written and ready, but **not wired into the app yet** — sign-in was explicitly deferred by the user to a later phase (folded into whichever phase picks it up next; update this doc when that's scheduled).
- Global layout: header/nav (file-based routes replacing hash routes), footer, light/dark theme provider using the ported design tokens. No auth UI in the header for now.
- Core typing test engine: all durations + word mode, live WPM/accuracy/net, result screen, results saved to localStorage (guest-only — no accounts yet).
- SEO-ready home page (server component, metadata, JSON-LD).
- Stub routes for every remaining nav item so navigation is complete and nothing 404s, each labeled with the phase that will implement it.
- Gate: `next build` succeeds; sign-in works against a real (or documented placeholder) Supabase project; a full test run saves a result.

### Phase 2 — Practice Suite, Custom Tests, Dashboard & History
- Practice / Lessons pages.
- Benchmark mode (2-minute fixed test, tracked separately).
- Custom tests full CRUD against Supabase.
- Student dashboard: WPM trend chart, keyboard error heatmap, streaks/XP/achievements/daily challenge.
- History page with CSV export.
- Settings page: theme, high contrast, font size, hints, sound toggle — persisted to `profiles`.
- Gate: a signed-in user can create/edit/delete a custom test, see their trend/heatmap update after tests, and export history to CSV.

### Phase 3 — Arcade Games, Leaderboard, Certificates, PWA & Launch
- Port all 21 confirmed arcade games as isolated components sharing one game-loop hook (interval/timeout/listener cleanup pattern), with per-user stats in `game_stats`.
- Real multi-user leaderboard query.
- Certificate issuance flow against Supabase (DB-level uniqueness constraint), PDF generation, public `/verify` page.
- PWA: manifest + service worker (offline app-shell caching), installable.
- Final SEO pass (FAQ JSON-LD, sitemap.xml, robots.txt).
- Playwright smoke suite covering test flow, one game, certificate issuance, and leaderboard load.
- Gate: `next build` succeeds, smoke suite passes, deployed preview works end-to-end — this is the "done with the project" milestone.
