-- Adaptive Drilling Engine (Phase 2, item 9 — see src/lib/drills/ and the
-- Smart Practice page). Additive only: 0001-0010 stay untouched, and this file
-- does not depend on any of 0007-0010 (it only needs auth.users from 0001).
--
-- Smart Practice learns which keys, letter pairs and words a student misses or
-- types slowly. The browser keeps those counters on the device; this file just
-- lets a signed-in student's counters follow their account to other devices:
--
--   typing_stats      one row per student: a small JSON document of counters
--                     ({v, keys, pairs, words}, see src/lib/drills/stats.ts).
--                     Never the typed text. Read-only from the client
--                     (RLS select-own).
--   save_typing_stats() the ONLY way the row changes. security definer, reads
--                     auth.uid() itself (so you can only write your own row),
--                     keeps just the four known top-level fields, and refuses
--                     anything over 100 kB.
--
-- Nothing here is competitive — the counters only shape a student's own
-- drills — so, unlike results and ratings, there is nothing to verify; the
-- size cap is only there so a row can't be used as free storage.
--
-- Reset ("Forget my data" on the Smart Practice page) is save_typing_stats('{}').

create table if not exists public.typing_stats (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stats jsonb not null default '{}'::jsonb check (jsonb_typeof(stats) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.typing_stats enable row level security;

drop policy if exists "users view their own typing stats" on public.typing_stats;
create policy "users view their own typing stats"
  on public.typing_stats for select
  using (auth.uid() = user_id);

-- Same lesson as 0004_grants.sql: RLS only filters rows, and Supabase's default
-- privileges hand every new table to anon/authenticated, so take everything
-- back and give out exactly one thing: reading your own row.
revoke all on table public.typing_stats from public, anon, authenticated;
grant select on public.typing_stats to authenticated;

create or replace function public.save_typing_stats(p_stats jsonb)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_clean jsonb;
begin
  if v_user is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  if p_stats is null or jsonb_typeof(p_stats) <> 'object' then
    raise exception 'invalid_stats' using errcode = '22023';
  end if;
  if octet_length(p_stats::text) > 100000 then
    raise exception 'stats_too_large' using errcode = '54000';
  end if;

  if p_stats = '{}'::jsonb then
    v_clean := '{}'::jsonb;
  else
    -- Only the known tables survive, and each must be an object.
    v_clean := jsonb_build_object(
      'v', 1,
      'keys',  case when jsonb_typeof(p_stats -> 'keys')  = 'object' then p_stats -> 'keys'  else '{}'::jsonb end,
      'pairs', case when jsonb_typeof(p_stats -> 'pairs') = 'object' then p_stats -> 'pairs' else '{}'::jsonb end,
      'words', case when jsonb_typeof(p_stats -> 'words') = 'object' then p_stats -> 'words' else '{}'::jsonb end
    );
  end if;

  insert into public.typing_stats (user_id, stats, updated_at)
  values (v_user, v_clean, now())
  on conflict (user_id) do update set stats = excluded.stats, updated_at = now();
end;
$$;

revoke all on function public.save_typing_stats(jsonb) from public, anon;
grant execute on function public.save_typing_stats(jsonb) to authenticated;
