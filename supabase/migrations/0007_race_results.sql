-- Live Multiplayer Typing Races (Phase 2, item 5 — see src/lib/races for the
-- client side). Additive only — 0001-0006 are already deployed and stay
-- untouched.
--
-- Live races themselves need NO database: lobby, presence and progress all
-- travel over Supabase Realtime Broadcast/Presence channels (public channels,
-- enabled by default on every project). This table only stores each signed-in
-- player's own *result* of a finished race, so they get race history/stats
-- on every device and so the later ELO matchmaking item (docs/PROJECT_PLAN.md
-- item 6) has real history to rate from.
--
-- Deliberately NOT written into `results`: that table feeds the public
-- leaderboard view and certificates, and race speeds are self-reported by the
-- browser — they must not be able to pollute either until the anti-cheat item
-- (item 8) exists.
-- Re-run protection: once 0010 is installed this file has necessarily been applied
-- already, and running it again would undo part of 0010's integrity checks.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'results' and column_name = 'verified'
  ) then
    raise exception '0010_anticheat.sql is already installed, so this file was applied before - skip it. Running it again would undo 0010.';
  end if;
end
$$;

create table if not exists public.race_results (
  id uuid primary key default gen_random_uuid(),
  race_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text,
  placement integer not null check (placement >= 1 and placement <= 5),
  player_count integer not null check (player_count >= 2 and player_count <= 5),
  finished boolean not null default true,
  wpm integer not null check (wpm >= 0 and wpm <= 300),
  accuracy integer not null check (accuracy >= 0 and accuracy <= 100),
  net_wpm integer not null check (net_wpm >= 0 and net_wpm <= 300),
  finish_ms integer check (finish_ms is null or finish_ms >= 0),
  created_at timestamptz not null default now(),
  check (placement <= player_count),
  -- One row per player per race: a retried insert can never double-count a
  -- race (and the client uses the conflict to skip awarding XP twice).
  unique (race_id, user_id)
);

create index if not exists race_results_user_id_created_at_idx
  on public.race_results (user_id, created_at desc);

alter table public.race_results enable row level security;

drop policy if exists "users view their own race results" on public.race_results;
create policy "users view their own race results"
  on public.race_results for select
  using (auth.uid() = user_id);

drop policy if exists "users insert their own race results" on public.race_results;
create policy "users insert their own race results"
  on public.race_results for insert
  with check (auth.uid() = user_id);

-- Same lesson as 0004_grants.sql: RLS only filters rows, the base table-level
-- grant is still required. Insert + select only — a race result is a record,
-- never edited or deleted from the client.
grant select, insert on public.race_results to authenticated;
