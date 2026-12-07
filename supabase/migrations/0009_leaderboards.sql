-- Global & Per-Country Leaderboards (Phase 2, item 7 — see src/lib/leaderboard
-- for the client side). Additive only — 0001-0008 are already deployed and
-- stay untouched. REQUIRES 0008_race_ratings.sql (the race-rating board reads
-- race_ratings), so run 0007 and 0008 first.
--
-- What this adds
--   * Opt-in. Nobody appears on a public board until they press "Join the
--     leaderboard", pick a PUBLIC nickname and a country. The account's real
--     name (profiles.display_name, often a Google full name) and avatar are
--     never published. Leaving hides the player again, instantly.
--   * Two boards: typing speed (best net WPM per player, all-time / last 30
--     days / last 7 days) and race rating (all-time), each worldwide or for
--     one country.
--   * Everything is read through security-definer functions that return ONLY
--     the public projection (nickname, country, score), never an account id
--     or a raw result.
--
-- Two privacy holes from 0001/0004 are closed here, because a consent-based
-- leaderboard is pointless while these exist:
--   1. "leaderboard rows are publicly readable" let ANYONE holding the public
--      anon key read every raw row of `results` (every user's id, speeds and
--      timestamps). Dropped, and anon loses SELECT on results. Owners still
--      read their own rows (the "view their own results" policy) and the
--      admin panel uses the service-role key, so nothing in the app changes.
--   2. The old `leaderboard` view published every user's real display name and
--      avatar to the anon role, with no consent. Nothing in the app reads it;
--      dropped.
--
-- Known limit, same as the races: scores are reported by the browser. The
-- boards apply sanity filters (accuracy, minimum length, a speed ceiling) but
-- are only as trustworthy as self-reported results until the anti-cheat item
-- (8) lands.

do $$
begin
  if to_regclass('public.race_ratings') is null then
    raise exception 'Run 0008_race_ratings.sql (and 0007) before 0009_leaderboards.sql';
  end if;
end
$$;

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

-- ---------------------------------------------------------------------
-- 1. Close the holes
-- ---------------------------------------------------------------------
drop policy if exists "leaderboard rows are publicly readable" on public.results;
revoke select on public.results from anon;
drop view if exists public.leaderboard;

-- ---------------------------------------------------------------------
-- 2. Opt-in profile fields. NOT added to the column-level UPDATE grant from
--    0003: they can only change through set_leaderboard_profile() below, which
--    validates them. (Direct reads of your own row work: 0004 granted SELECT.)
-- ---------------------------------------------------------------------
alter table public.profiles
  add column if not exists leaderboard_opt_in boolean not null default false,
  add column if not exists leaderboard_name text,
  add column if not exists country text;

alter table public.profiles drop constraint if exists profiles_leaderboard_name_check;
alter table public.profiles add constraint profiles_leaderboard_name_check
  check (leaderboard_name is null or char_length(leaderboard_name) between 2 and 20);

alter table public.profiles drop constraint if exists profiles_country_check;
alter table public.profiles add constraint profiles_country_check
  check (country is null or country ~ '^[A-Z]{2}$');

-- Appearing on a board always means having both a nickname and a country.
alter table public.profiles drop constraint if exists profiles_leaderboard_complete_check;
alter table public.profiles add constraint profiles_leaderboard_complete_check
  check (not leaderboard_opt_in or (leaderboard_name is not null and country is not null));

create index if not exists profiles_leaderboard_country_idx
  on public.profiles (country) where leaderboard_opt_in;

-- Period filters ("last 7 days") scan results by time.
create index if not exists results_created_at_idx on public.results (created_at desc);

-- ---------------------------------------------------------------------
-- 3. Country list — mirrors COUNTRY_CODES in src/lib/leaderboard/countries.ts.
-- ---------------------------------------------------------------------
create or replace function public.leaderboard_country_ok(p_code text)
returns boolean
language sql immutable
as $$
  select p_code = any (array[
    'AD', 'AE', 'AF', 'AG', 'AI', 'AL', 'AM', 'AO', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AW', 'AX',
    'AZ', 'BA', 'BB', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BL', 'BM', 'BN', 'BO', 'BQ',
    'BR', 'BS', 'BT', 'BW', 'BY', 'BZ', 'CA', 'CC', 'CD', 'CF', 'CG', 'CH', 'CI', 'CK', 'CL',
    'CM', 'CN', 'CO', 'CR', 'CU', 'CV', 'CW', 'CX', 'CY', 'CZ', 'DE', 'DJ', 'DK', 'DM', 'DO',
    'DZ', 'EC', 'EE', 'EG', 'EH', 'ER', 'ES', 'ET', 'FI', 'FJ', 'FK', 'FM', 'FO', 'FR', 'GA',
    'GB', 'GD', 'GE', 'GF', 'GG', 'GH', 'GI', 'GL', 'GM', 'GN', 'GP', 'GQ', 'GR', 'GS', 'GT',
    'GU', 'GW', 'GY', 'HK', 'HN', 'HR', 'HT', 'HU', 'ID', 'IE', 'IL', 'IM', 'IN', 'IO', 'IQ',
    'IR', 'IS', 'IT', 'JE', 'JM', 'JO', 'JP', 'KE', 'KG', 'KH', 'KI', 'KM', 'KN', 'KP', 'KR',
    'KW', 'KY', 'KZ', 'LA', 'LB', 'LC', 'LI', 'LK', 'LR', 'LS', 'LT', 'LU', 'LV', 'LY', 'MA',
    'MC', 'MD', 'ME', 'MF', 'MG', 'MH', 'MK', 'ML', 'MM', 'MN', 'MO', 'MP', 'MQ', 'MR', 'MS',
    'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ', 'NA', 'NC', 'NE', 'NF', 'NG', 'NI', 'NL', 'NO',
    'NP', 'NR', 'NU', 'NZ', 'OM', 'PA', 'PE', 'PF', 'PG', 'PH', 'PK', 'PL', 'PM', 'PN', 'PR',
    'PS', 'PT', 'PW', 'PY', 'QA', 'RE', 'RO', 'RS', 'RU', 'RW', 'SA', 'SB', 'SC', 'SD', 'SE',
    'SG', 'SH', 'SI', 'SJ', 'SK', 'SL', 'SM', 'SN', 'SO', 'SR', 'SS', 'ST', 'SV', 'SX', 'SY',
    'SZ', 'TC', 'TD', 'TG', 'TH', 'TJ', 'TK', 'TL', 'TM', 'TN', 'TO', 'TR', 'TT', 'TV', 'TW',
    'TZ', 'UA', 'UG', 'US', 'UY', 'UZ', 'VA', 'VC', 'VE', 'VG', 'VI', 'VN', 'VU', 'WF', 'WS',
    'YE', 'YT', 'ZA', 'ZM', 'ZW'
  ]);
$$;

-- ---------------------------------------------------------------------
-- 4. Join / edit / leave. The only way these three columns change.
--    Joining (p_opt_in = true) validates and stores nickname + country;
--    leaving (false) only hides you and keeps the nickname/country so
--    rejoining is one click. Errors are short codes the UI turns into text.
-- ---------------------------------------------------------------------
create or replace function public.set_leaderboard_profile(p_opt_in boolean, p_name text, p_country text)
returns table (opted_in boolean, nickname text, country_code text)
language plpgsql
security definer set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_name text;
  v_country text;
  v_admin boolean;
  v_flat text;
begin
  if v_user is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;

  if not coalesce(p_opt_in, false) then
    insert into public.profiles (id, leaderboard_opt_in)
    values (v_user, false)
    on conflict (id) do update set leaderboard_opt_in = false;
    return query
      select p.leaderboard_opt_in, p.leaderboard_name, p.country from public.profiles p where p.id = v_user;
    return;
  end if;

  -- Collapse runs of whitespace and trim, so "  Ada   Lovelace " is one tidy name.
  v_name := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_country := upper(btrim(coalesce(p_country, '')));

  if char_length(v_name) < 2 or char_length(v_name) > 20 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  -- No markup, control characters or invisible/direction-changing characters
  -- (they are used to impersonate or to scramble a table), and at least one
  -- character that is neither whitespace nor punctuation.
  if v_name ~ '[\u0001-\u001f\u007f-\u009f<>\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]'
     or v_name !~ '[^[:space:][:punct:]]' then
    raise exception 'invalid_name' using errcode = '22023';
  end if;

  -- Names that pass for staff are reserved, except for admins themselves.
  select (role = 'admin') into v_admin from public.profiles where id = v_user;
  v_flat := lower(regexp_replace(v_name, '[^[:alnum:]]', '', 'g'));
  if not coalesce(v_admin, false) and v_flat ~ '(admin|moderator|typegenius)' then
    raise exception 'reserved_name' using errcode = '22023';
  end if;

  if not public.leaderboard_country_ok(v_country) then
    raise exception 'invalid_country' using errcode = '22023';
  end if;

  insert into public.profiles (id, leaderboard_opt_in, leaderboard_name, country)
  values (v_user, true, v_name, v_country)
  on conflict (id) do update
    set leaderboard_opt_in = true,
        leaderboard_name = excluded.leaderboard_name,
        country = excluded.country;

  return query
    select p.leaderboard_opt_in, p.leaderboard_name, p.country from public.profiles p where p.id = v_user;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. The boards. leaderboard_ranked() is internal (no client can execute it);
--    the three public functions below wrap it.
--
--    speed  score = best net WPM, detail = accuracy of that run. Only runs
--           with accuracy >= 90, at least 15 seconds long and net WPM 1-250
--           count; a run dated in the future never counts. One entry per
--           player; ties on score then accuracy share a rank.
--    race   score = Elo rating, detail = rated races played. Needs 5+ rated
--           races (below that the number is still provisional). Always
--           all-time — a rating is already a running figure.
--
--    p_period: 'all' | 'month' (last 30 days) | 'week' (last 7 days).
--    p_country: null = worldwide, or an ISO code.
-- ---------------------------------------------------------------------
create or replace function public.leaderboard_ranked(p_board text, p_period text, p_country text)
returns table (
  rank bigint,
  user_id uuid,
  nickname text,
  country text,
  score integer,
  detail integer,
  achieved_at timestamptz
)
language plpgsql stable
security definer set search_path = public
as $$
#variable_conflict use_column
declare
  v_since timestamptz;
begin
  if p_board is null or p_board not in ('speed', 'race') then
    raise exception 'invalid_board' using errcode = '22023';
  end if;
  if p_period is null or p_period not in ('all', 'month', 'week') then
    raise exception 'invalid_period' using errcode = '22023';
  end if;
  if p_country is not null and p_country !~ '^[A-Z]{2}$' then
    raise exception 'invalid_country' using errcode = '22023';
  end if;

  v_since := case p_period
    when 'week' then now() - interval '7 days'
    when 'month' then now() - interval '30 days'
    else null
  end;

  if p_board = 'speed' then
    return query
    with eligible as (
      select r.user_id, r.net_wpm, r.accuracy, r.created_at, p.leaderboard_name as nick, p.country as cc
      from public.results r
      join public.profiles p on p.id = r.user_id
      where p.leaderboard_opt_in
        and (p_country is null or p.country = p_country)
        and r.accuracy >= 90
        and r.duration_seconds >= 15
        and r.net_wpm between 1 and 250
        and r.created_at <= now() + interval '5 minutes'
        and (v_since is null or r.created_at >= v_since)
    ),
    best as (
      select distinct on (e.user_id) e.user_id, e.nick, e.cc, e.net_wpm, e.accuracy, e.created_at
      from eligible e
      order by e.user_id, e.net_wpm desc, e.accuracy desc, e.created_at asc
    )
    select rank() over (order by b.net_wpm desc, b.accuracy desc),
           b.user_id, b.nick, b.cc, b.net_wpm, b.accuracy, b.created_at
    from best b;
  else
    return query
    select rank() over (order by rr.rating desc, rr.games desc),
           rr.user_id, p.leaderboard_name, p.country, rr.rating, rr.games, rr.updated_at
    from public.race_ratings rr
    join public.profiles p on p.id = rr.user_id
    where p.leaderboard_opt_in
      and rr.games >= 5
      and (p_country is null or p.country = p_country);
  end if;
end;
$$;

-- One page of a board. `total` is the number of ranked players in the scope.
create or replace function public.get_leaderboard(
  p_board text,
  p_period text default 'all',
  p_country text default null,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  rank bigint,
  nickname text,
  country text,
  score integer,
  detail integer,
  achieved_at timestamptz,
  is_me boolean,
  total bigint
)
language plpgsql stable
security definer set search_path = public
as $$
#variable_conflict use_column
declare
  v_me uuid := auth.uid();
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
begin
  return query
  select r.rank, r.nickname, r.country, r.score, r.detail, r.achieved_at,
         (v_me is not null and r.user_id = v_me),
         count(*) over ()
  from public.leaderboard_ranked(p_board, p_period, nullif(p_country, '')) r
  order by r.rank, r.achieved_at, r.nickname, r.user_id
  limit v_limit offset v_offset;
end;
$$;

-- The signed-in caller's own place on a board, wherever it falls (empty when
-- they are not on it: not joined, or not enough qualifying results yet).
create or replace function public.get_my_leaderboard_rank(
  p_board text,
  p_period text default 'all',
  p_country text default null
)
returns table (
  rank bigint,
  score integer,
  detail integer,
  total bigint
)
language plpgsql stable
security definer set search_path = public
as $$
#variable_conflict use_column
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    return;
  end if;
  return query
  with ranked as (
    select * from public.leaderboard_ranked(p_board, p_period, nullif(p_country, ''))
  )
  select a.rank, a.score, a.detail, (select count(*) from ranked)
  from ranked a
  where a.user_id = v_me;
end;
$$;

-- Countries that have at least one ranked player on a board, most players first,
-- so the country picker never offers an empty board.
create or replace function public.get_leaderboard_countries(p_board text, p_period text default 'all')
returns table (
  country text,
  players bigint
)
language plpgsql stable
security definer set search_path = public
as $$
#variable_conflict use_column
begin
  return query
  select r.country, count(*)
  from public.leaderboard_ranked(p_board, p_period, null) r
  group by r.country
  order by count(*) desc, r.country;
end;
$$;

-- Postgres (and Supabase's default privileges) grant EXECUTE on new functions
-- to everyone; lock each one down explicitly. The boards are public; joining
-- and "my rank" need a signed-in user; the internal ranking is nobody's.
revoke all on function public.leaderboard_ranked(text, text, text) from public, anon, authenticated;

revoke all on function public.get_leaderboard(text, text, text, integer, integer) from public;
grant execute on function public.get_leaderboard(text, text, text, integer, integer) to anon, authenticated;

revoke all on function public.get_leaderboard_countries(text, text) from public;
grant execute on function public.get_leaderboard_countries(text, text) to anon, authenticated;

revoke all on function public.get_my_leaderboard_rank(text, text, text) from public, anon;
grant execute on function public.get_my_leaderboard_rank(text, text, text) to authenticated;

revoke all on function public.set_leaderboard_profile(boolean, text, text) from public, anon;
grant execute on function public.set_leaderboard_profile(boolean, text, text) to authenticated;
