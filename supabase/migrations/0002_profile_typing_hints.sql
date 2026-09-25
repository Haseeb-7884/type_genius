-- TypeGenius schema update (Phase 1, Step 1 continued)
-- Run with: supabase db push  (or paste into the Supabase SQL editor)
--
-- 0001_init.sql shipped before two things the account-sync work needs:
--   1. AppSettings.typingHints existed on the frontend (src/lib/types.ts)
--      with no matching `profiles` column.
--   2. certificates had nowhere to store the name a guest typed in before
--      signing in — it only ever lived in a local-only name map, so a
--      certificate pulled down on a second device had no name to show.
-- Both are additive columns on tables 0001 already created, so this is a
-- plain ALTER, not a rewrite — and it's a new file, not an edit to 0001,
-- which is already deployed and stays untouched as a historical record.

alter table public.profiles
  add column if not exists typing_hints boolean not null default true;

alter table public.certificates
  add column if not exists holder_name text;
