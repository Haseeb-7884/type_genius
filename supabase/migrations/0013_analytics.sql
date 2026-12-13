-- Site analytics: first-party, cookieless visit statistics shown at /admin/analytics.
-- Additive only: 0001-0012 are already deployed and stay untouched. Run once in
-- the Supabase SQL editor (or `supabase db push`). Safe to re-run.
--
-- What is stored (one row per page view or conversion event):
--   page path (no query string), country (derived from the visitor's IP by the
--   host; the IP itself is NEVER stored), device type, browser, operating
--   system, where the visit came from, and `visitor`: a hash that mixes the IP,
--   browser and a salt that changes EVERY DAY, so it can count unique visitors
--   per day but cannot follow anyone from one day to the next or be reversed.
--
-- Who can do what
--   * Nobody can read or write this table through the public API (RLS is on and
--     there are no policies and no grants for anon / authenticated).
--   * The site writes events with the service-role key from /api/collect.
--   * The admin panel reads totals through the two functions below, which only
--     the service role may execute.

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('pageview', 'test_complete', 'sign_up')),
  path text not null check (char_length(path) between 1 and 200),
  -- How the visit started. 'Internal' = a click inside the site (not a new visit).
  channel text not null default 'Direct'
    check (channel in ('Direct', 'Google', 'Bing', 'Other search', 'Social', 'Referral', 'Internal')),
  ref_host text check (ref_host is null or char_length(ref_host) <= 80),
  country text check (country is null or country ~ '^[A-Z]{2}$'),
  device text not null default 'desktop' check (device in ('desktop', 'mobile', 'tablet')),
  browser text not null default 'Other' check (char_length(browser) <= 30),
  os text not null default 'Other' check (char_length(os) <= 30),
  visitor text not null check (char_length(visitor) between 8 and 64)
);

create index if not exists analytics_events_created_idx on public.analytics_events (created_at);
create index if not exists analytics_events_kind_created_idx on public.analytics_events (kind, created_at);

alter table public.analytics_events enable row level security;
revoke all on public.analytics_events from anon, authenticated;
revoke all on sequence public.analytics_events_id_seq from anon, authenticated;

-- Everything the Analytics page needs for one time window, as one JSON document.
-- "visitors" counts distinct daily hashes, so someone who visits on 3 different
-- days counts 3 times (that is the price of not tracking people across days).
create or replace function public.admin_traffic_report(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with ev as (
    select * from public.analytics_events where created_at >= p_from and created_at < p_to
  ),
  pv as (select * from ev where kind = 'pageview'),
  entries as (select * from pv where channel <> 'Internal'),
  tests_by_country as (
    select country, count(*) as tests from ev where kind = 'test_complete' and country is not null group by country
  )
  select jsonb_build_object(
    'views', (select count(*) from pv),
    'visitors', (select count(distinct visitor) from pv),
    'tests', (select count(*) from ev where kind = 'test_complete'),
    'signups', (select count(*) from ev where kind = 'sign_up'),
    'unknown_country_visitors', (select count(distinct visitor) from pv where country is null),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d, 'views', v, 'visitors', u) order by d)
      from (
        select (created_at at time zone 'UTC')::date as d, count(*) as v, count(distinct visitor) as u
        from pv group by 1
      ) t
    ), '[]'::jsonb),
    'countries', coalesce((
      select jsonb_agg(
        jsonb_build_object('code', c.country, 'visitors', c.u, 'views', c.v, 'tests', coalesce(tc.tests, 0))
        order by c.u desc, c.v desc, c.country
      )
      from (
        select country, count(*) as v, count(distinct visitor) as u from pv where country is not null group by country
      ) c
      left join tests_by_country tc on tc.country = c.country
    ), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(jsonb_build_object('name', device, 'visitors', u, 'views', v) order by u desc, device)
      from (select device, count(*) as v, count(distinct visitor) as u from pv group by device) t
    ), '[]'::jsonb),
    'browsers', coalesce((
      select jsonb_agg(jsonb_build_object('name', browser, 'visitors', u) order by u desc, browser)
      from (select browser, count(distinct visitor) as u from pv group by browser order by u desc, browser limit 8) t
    ), '[]'::jsonb),
    'systems', coalesce((
      select jsonb_agg(jsonb_build_object('name', os, 'visitors', u) order by u desc, os)
      from (select os, count(distinct visitor) as u from pv group by os order by u desc, os limit 8) t
    ), '[]'::jsonb),
    'channels', coalesce((
      select jsonb_agg(jsonb_build_object('name', channel, 'visits', n) order by n desc, channel)
      from (select channel, count(*) as n from entries group by channel) t
    ), '[]'::jsonb),
    'referrers', coalesce((
      select jsonb_agg(jsonb_build_object('name', ref_host, 'visits', n) order by n desc, ref_host)
      from (
        select ref_host, count(*) as n from entries where ref_host is not null
        group by ref_host order by n desc, ref_host limit 10
      ) t
    ), '[]'::jsonb),
    'pages', coalesce((
      select jsonb_agg(jsonb_build_object('path', path, 'views', v, 'visitors', u) order by v desc, path)
      from (
        select path, count(*) as v, count(distinct visitor) as u from pv
        group by path order by v desc, path limit 100
      ) t
    ), '[]'::jsonb),
    'landing', coalesce((
      select jsonb_agg(jsonb_build_object('path', path, 'visits', n) order by n desc, path)
      from (select path, count(*) as n from entries group by path order by n desc, path limit 15) t
    ), '[]'::jsonb)
  );
$$;

-- Last N calendar months (UTC), oldest first. Months with no events are left out.
create or replace function public.admin_traffic_monthly(p_months integer default 6)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object('month', m, 'views', v, 'visitors', u, 'tests', t, 'signups', s) order by m
  ), '[]'::jsonb)
  from (
    select
      date_trunc('month', created_at at time zone 'UTC')::date as m,
      count(*) filter (where kind = 'pageview') as v,
      count(distinct visitor) filter (where kind = 'pageview') as u,
      count(*) filter (where kind = 'test_complete') as t,
      count(*) filter (where kind = 'sign_up') as s
    from public.analytics_events
    where created_at >= (
      (date_trunc('month', now() at time zone 'UTC') - make_interval(months => greatest(p_months, 1) - 1)) at time zone 'UTC'
    )
    group by 1
  ) x;
$$;

-- Deletes events older than p_keep_days (never fewer than 30). The site calls
-- this now and then from /api/collect, so the table does not grow forever.
create or replace function public.analytics_prune(p_keep_days integer default 400)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  removed integer;
begin
  delete from public.analytics_events
  where created_at < now() - make_interval(days => greatest(p_keep_days, 30));
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.admin_traffic_report(timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.admin_traffic_monthly(integer) from public, anon, authenticated;
revoke all on function public.analytics_prune(integer) from public, anon, authenticated;
grant execute on function public.admin_traffic_report(timestamptz, timestamptz) to service_role;
grant execute on function public.admin_traffic_monthly(integer) to service_role;
grant execute on function public.analytics_prune(integer) to service_role;
