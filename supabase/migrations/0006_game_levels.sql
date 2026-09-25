-- Per-Game Level Progression (Phase 1, item 3 — see src/lib/games/levels.ts
-- and src/lib/storage/game-stats.ts for the client-side half).
-- Additive only — 0001-0005 are already deployed and stay untouched.
--
-- One new column on the existing game_stats table rather than a new table:
-- unlocked level is just another per-user-per-game number alongside
-- best_score/played_count, and game_stats already has the right primary
-- key (user_id, game_key), RLS policy and grants (0001_init.sql,
-- 0004_grants.sql) for a user to read/write only their own rows — nothing
-- else needs to change for this column to be safely writable from the
-- client the same way best_score already is.
alter table public.game_stats
  add column if not exists unlocked_level integer not null default 1;
