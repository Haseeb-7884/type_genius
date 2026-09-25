-- Fix missing table-level GRANTs (Phase 1 follow-up).
-- Additive only — 0001-0003 are already deployed and stay untouched; this
-- is the next numbered migration on top of them.
--
-- Root cause: RLS policies (0001_init.sql) only ever FILTER ROWS. Postgres
-- still requires a base table-level GRANT before RLS is even evaluated —
-- 0001 enabled RLS and added policies but never ran the GRANTs that let
-- `authenticated`/`anon` reach those tables at all. Every client-side read
-- (including the profiles.role check the login page and admin guard run)
-- was failing with 403 "permission denied for table ..." the whole time;
-- the app's own try/catch around sync calls just swallowed it silently.
-- Run once in the Supabase SQL editor (or `supabase db push`).

grant usage on schema public to authenticated, anon;

-- profiles: read own row (owner-only RLS policy, 0001). UPDATE is already
-- column-scoped by 0003 — leave that alone, this only adds SELECT.
grant select on public.profiles to authenticated;

-- results: owner reads/writes their own; the public leaderboard policy
-- ("using (true)") means guests need SELECT too.
grant select, insert on public.results to authenticated;
grant select on public.results to anon;

-- custom_tests: full CRUD, owner-only (no public policy).
grant select, insert, update, delete on public.custom_tests to authenticated;

-- certificates: owner issues/reads their own; "verifiable by code" policy
-- is public, so /verify needs anon SELECT too.
grant select, insert on public.certificates to authenticated;
grant select on public.certificates to anon;

-- game_stats: full CRUD, owner-only.
grant select, insert, update, delete on public.game_stats to authenticated;

-- leaderboard view: public, viewable signed out.
grant select on public.leaderboard to authenticated, anon;
