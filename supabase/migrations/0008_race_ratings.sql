  -- Skill-Based Race Matchmaking (Phase 2, item 6 — see src/lib/races/rating.ts
  -- and matchmaking.ts for the client side). Additive only — 0001-0007 are
  -- already deployed and stay untouched. Does NOT depend on 0007.
  --
  -- Matching itself needs no database: every waiting browser publishes its
  -- rating over Realtime Presence and the lobby groups players by it. This file
  -- only makes a signed-in player's rating durable and follow their account:
  --
  --   race_ratings        one row per player: rating, rated-race count, peak.
  --                       Read-only from the client (RLS select-own).
  --   race_rating_events  one row per (race, player) so a retried call can
  --                       never apply the same race twice. No client access.
  --   apply_race_rating() the ONLY way a rating changes. security definer, and
  --                       it reads auth.uid() itself, so a caller can only
  --                       move their own row; it also uses the rating STORED
  --                       here as "my rating" instead of trusting a number from
  --                       the browser, and caps a single race's swing at K.
  --
  -- The Elo maths below mirrors src/lib/races/rating.ts line for line (same K
  -- factors, same half-up rounding) — change them together.
  --
  -- Known limit, same as the races themselves: the opponents' ratings and the
  -- result against each are reported by the browser, so ratings are only as
  -- trustworthy as self-reported races until the anti-cheat item (8) lands.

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

  create table if not exists public.race_ratings (
    user_id uuid primary key references auth.users (id) on delete cascade,
    rating integer not null default 1000 check (rating between 100 and 3000),
    games integer not null default 0 check (games >= 0),
    peak_rating integer not null default 1000 check (peak_rating between 100 and 3000),
    updated_at timestamptz not null default now()
  );

  alter table public.race_ratings enable row level security;

  drop policy if exists "users view their own race rating" on public.race_ratings;
  create policy "users view their own race rating"
    on public.race_ratings for select
    using (auth.uid() = user_id);

  -- Same lesson as 0004_grants.sql: RLS only filters rows, the table-level
  -- grant is still required. Select only — writes go through the function below.
  grant select on public.race_ratings to authenticated;

  create table if not exists public.race_rating_events (
    race_id text not null,
    user_id uuid not null references auth.users (id) on delete cascade,
    rating_before integer not null,
    rating_after integer not null,
    delta integer not null,
    created_at timestamptz not null default now(),
    primary key (race_id, user_id)
  );

  -- RLS on with no policy and no grant: only the security-definer function
  -- below can touch this table.
  alter table public.race_rating_events enable row level security;

  create or replace function public.apply_race_rating(p_race_id text, p_opponents jsonb)
  returns table (
    before_rating integer,
    after_rating integer,
    rating_delta integer,
    total_games integer,
    was_applied boolean
  )
  language plpgsql
  security definer set search_path = public
  as $$
  declare
    v_user uuid := auth.uid();
    v_rating integer;
    v_games integer;
    v_k double precision;
    v_surplus double precision := 0;
    v_n integer := 0;
    v_opp jsonb;
    v_opp_rating double precision;
    v_score double precision;
    v_delta integer;
    v_after integer;
    v_prev public.race_rating_events%rowtype;
  begin
    if v_user is null then
      raise exception 'not signed in' using errcode = '28000';
    end if;
    if p_race_id is null or length(p_race_id) = 0 or length(p_race_id) > 64 then
      raise exception 'invalid race id' using errcode = '22023';
    end if;
    if p_opponents is null
      or jsonb_typeof(p_opponents) <> 'array'
      or jsonb_array_length(p_opponents) < 1
      or jsonb_array_length(p_opponents) > 4 then
      raise exception 'invalid opponents' using errcode = '22023';
    end if;

    -- First rated race creates the row at the starting rating; the row lock then
    -- serializes two tabs finishing at the same moment.
    insert into public.race_ratings (user_id) values (v_user) on conflict (user_id) do nothing;
    select r.rating, r.games into v_rating, v_games
    from public.race_ratings r
    where r.user_id = v_user
    for update;

    -- Already applied (a retried call): return what happened, change nothing.
    select * into v_prev
    from public.race_rating_events e
    where e.race_id = p_race_id and e.user_id = v_user;
    if found then
      return query select v_prev.rating_before, v_prev.rating_after, v_prev.delta, v_games, false;
      return;
    end if;

    v_k := case when v_games < 10 then 40 else 24 end;

    for v_opp in select * from jsonb_array_elements(p_opponents) loop
      if jsonb_typeof(v_opp) <> 'object'
        or jsonb_typeof(v_opp -> 'rating') <> 'number'
        or jsonb_typeof(v_opp -> 'score') <> 'number' then
        raise exception 'invalid opponent' using errcode = '22023';
      end if;
      v_score := (v_opp ->> 'score')::double precision;
      if v_score not in (0, 0.5, 1) then
        raise exception 'invalid score' using errcode = '22023';
      end if;
      v_opp_rating := least(3000, greatest(100, floor((v_opp ->> 'rating')::double precision + 0.5)));
      v_surplus := v_surplus + v_score - 1 / (1 + power(10, (v_opp_rating - v_rating::double precision) / 400.0));
      v_n := v_n + 1;
    end loop;

    v_delta := floor(v_k * v_surplus / v_n + 0.5)::integer;
    v_after := least(3000, greatest(100, v_rating + v_delta));

    update public.race_ratings r
    set rating = v_after,
        games = r.games + 1,
        peak_rating = greatest(r.peak_rating, v_after),
        updated_at = now()
    where r.user_id = v_user;

    insert into public.race_rating_events (race_id, user_id, rating_before, rating_after, delta)
    values (p_race_id, v_user, v_rating, v_after, v_after - v_rating);

    return query select v_rating, v_after, v_after - v_rating, v_games + 1, true;
  end;
  $$;

  -- Postgres grants EXECUTE on new functions to PUBLIC by default; only signed-in
  -- callers may use this one (same hygiene as 0005_xp_streak_functions.sql).
  revoke all on function public.apply_race_rating(text, jsonb) from public;
  grant execute on function public.apply_race_rating(text, jsonb) to authenticated;
