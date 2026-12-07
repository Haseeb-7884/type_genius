# TypeGenius

A free typing test, practice, and arcade platform — a ground-up rebuild of
the legacy TypeGenius on **Next.js (App Router, TypeScript)** with
**Supabase (Postgres + Auth)** as the backend. See
**[docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md)** for the full requirements,
current status, and the phase-by-phase roadmap.

## Status

Every core feature is built and works fully signed out: the typing test
engine (Timed Text + Word Mode), practice drills, structured lessons, a
2-minute benchmark, custom tests (full CRUD), a dashboard (WPM trend,
keyboard error heatmap, streaks, XP, achievements, daily challenge),
certificates (client-side PDF generation + code verification), history with
CSV export, opt-in global and per-country leaderboards (typing speed and race
rating), live multiplayer races with skill-based matchmaking, server-checked
anti-cheat (results are verified against a keystroke-timing proof before they
can rank), **Smart Practice** (drills built from your own weak keys, letter
pairs and words), and 4 playable arcade games (17 more catalogued as "coming
soon"). Phase 2 of the plan is complete.

**`/dashboard` is now a full app-shell dashboard** (sidebar + topbar), the
same pattern as the `/admin` panel, and where every sign-in/sign-up now
lands. Its sidebar links out to every live feature above, plus a Roadmap
page listing what's still to come as non-clickable "Soon" cards — the plan
itself lives in one shared file (`src/lib/roadmap.ts`) so the admin and user
roadmap pages can never disagree. It works fully signed out too; there's no
account gate on it.

**Accounts (Phase 1, Step 1) are live**: email/password sign-up and
sign-in, a session-refresh proxy, password reset, and an account section on
Settings. Every guest data type — results, custom tests, certificates, game
stats, and settings — syncs to Supabase in the background when signed in,
and merges back down on sign-in from another device. Google sign-in is
built (the button is visible) but disabled until the production domain is
connected, since Google OAuth needs a real redirect URI registered first.

Guest mode was never a stopgap — it's the permanent default. An account is
strictly additive: everything already works without one, and signing in
only adds cross-device sync on top.

## Setup

```bash
npm install
cp .env.local.example .env.local   # fill in your Supabase project's values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without a `.env.local`,
the app still runs fully in guest mode — every `isSupabaseConfigured()`
check fails closed, so sign-in/sync code paths just no-op instead of
throwing.

To stand up your own Supabase project: create it, then run every migration
in `supabase/migrations/` in order (`supabase db push`, or paste each file
into the SQL editor) before signing in for the first time.

Verify a production build with:

```bash
npm run build
```

## Project structure

```
src/
  app/                 Routes (file-based routing — one folder per page)
    login/, signup/    Email/password auth pages
    auth/              /callback (email links), /forgot-password, /update-password
  components/
    auth/               Login/signup forms, Google placeholder, sign-in sync provider
    layout/             Header (+ account menu), Footer, theme provider/toggle
    settings/           Settings page + its Account section
    typing/              The typing test engine + result screen
    games/               Arcade game shell + the 4 implemented games
    ...                  One folder per feature page (dashboard, certificates, etc.)
  lib/
    supabase/            Browser/server Supabase clients, auth hook, and sync.ts
                          (the guest-storage <-> Supabase bridge)
    storage/              Per-feature local-storage modules — always the source
                          every component reads from; each pushes to Supabase
                          in the background when signed in (see sync.ts)
    typing/                Passage/word library, WPM/accuracy math, save/guest storage
    anticheat/             Keystroke-timing proof recorder, pending-proof store, verdict texts
                          (the server side is supabase/migrations/0010_anticheat.sql)
    drills/                Smart Practice: counters (stats.ts), weak-spot analysis, drill
                          generator, word list, device + account storage
    xp/                     Account-Wide XP & Level System: level table + XP formulas —
                          the only place XP amounts are computed (see sync.ts for where
                          they're actually awarded)
    types.ts               Shared TypeScript types (mirrors the SQL schema)
    nav.ts                  Single source of truth for the site's nav
  proxy.ts                Next.js 16's middleware.ts replacement — refreshes the
                          Supabase session cookie on every request
supabase/
  migrations/             0001_init.sql (full schema, RLS) through
                          0011_typing_stats.sql — run all eleven, in order
docs/
  PROJECT_PLAN.md        Full requirements, current status, and the roadmap
```

## A note on this Next.js version

This project was scaffolded with a very recent Next.js release, which
includes a few conventions that differ from older tutorials/training data —
most notably `middleware.ts` was renamed `proxy.ts` (see `src/proxy.ts`),
and `params`/`searchParams`/`cookies()` are async. If something looks
unfamiliar, check `node_modules/next/dist/docs/` before assuming it's a bug.

## Deploying

This app deploys cleanly to [Vercel](https://vercel.com/new) (native Next.js
hosting). Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
and `SUPABASE_SERVICE_ROLE_KEY` as environment variables there too — the
service-role key is server-only and must never be prefixed `NEXT_PUBLIC_`.
