# TypeGenius (rebuild)

A ground-up rebuild of the TypeGenius typing platform on **Next.js (App
Router, TypeScript)**, replacing the legacy single-file `index.html` app.
See **[docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md)** for the full
requirements list and the 3-phase build plan — this is Phase 1.

**Sign-in is deferred on purpose.** Phase 1 runs entirely on local (guest)
storage — no account, no backend setup required. Supabase (Postgres) +
Google sign-in are planned for a later phase; the database schema already
exists at `supabase/migrations/0001_init.sql` for when that lands, but
nothing in the app depends on it yet.

## What's working right now (Phase 1)

- File-based routing for every page the legacy app had (nav in `src/lib/nav.ts`).
- Light/dark theme toggle (top-right of the header).
- The core typing test engine at `/test`: Timed Text (30s–10min) and Word
  Mode, live WPM/accuracy/net WPM, and a result screen that flags
  certificate eligibility (40+ WPM). Every result saves to `localStorage`.
- Every other nav item (`/practice`, `/games`, `/dashboard`, `/certificates`,
  etc.) is a labeled placeholder saying which phase implements it, so
  navigation is complete and nothing 404s.

## Setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — that's it, no
environment variables or database needed for Phase 1.

Verify a production build with:

```bash
npm run build
```

## Project structure

```
src/
  app/                 Routes (file-based routing — one folder per page)
  components/
    layout/            Header, Footer, theme provider/toggle
    typing/             The typing test engine + result screen
    ui/                 Small shared UI (stub-page scaffold, phase badge)
  lib/
    supabase/           Browser/server Supabase clients (not wired up yet —
                         ready for the sign-in phase)
    typing/             Passage/word library, WPM/accuracy math, save/guest storage
    types.ts            Shared TypeScript types (mirrors the SQL schema)
    nav.ts              Single source of truth for the site's nav + build phase
supabase/
  migrations/0001_init.sql   Full schema + RLS policies + leaderboard view
                              (not connected to the app yet — see above)
docs/
  PROJECT_PLAN.md       Full requirements + 3-phase plan
```

## When sign-in is implemented later

The Supabase browser/server client helpers already exist in
`src/lib/supabase/` and the full schema is ready in
`supabase/migrations/0001_init.sql`. Wiring up Google sign-in will mean:
creating a Supabase project, running that migration, enabling Google in
Supabase Auth, adding `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
to `.env.local` (see `.env.local.example`), and re-adding the sign-in button,
auth callback route, and session-refresh proxy that were deliberately left
out of this phase.

## A note on this Next.js version

This project was scaffolded with a very recent Next.js release, which
includes a few conventions that differ from older tutorials/training data —
most notably `middleware.ts` was renamed `proxy.ts`, and `params`/
`searchParams`/`cookies()` are async. If something looks unfamiliar, check
`node_modules/next/dist/docs/` before assuming it's a bug.

## Deploying

This app deploys cleanly to [Vercel](https://vercel.com/new) (native Next.js
hosting) — no environment variables needed until the sign-in phase lands.
