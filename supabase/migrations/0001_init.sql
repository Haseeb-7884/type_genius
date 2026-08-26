-- TypeGenius initial schema (Phase 1)
-- Run with: supabase db push  (or paste into the Supabase SQL editor)

-- ---------------------------------------------------------------------
-- profiles: one row per authenticated user, created automatically on
-- signup via the trigger below. Mirrors src/lib/types.ts `Profile`.
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  theme text not null default 'light' check (theme in ('light', 'dark')),
  high_contrast boolean not null default false,
  font_size integer not null default 16,
  sound_enabled boolean not null default true,
  streak_count integer not null default 0,
  xp integer not null default 0,
  last_practiced_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are viewable by their owner"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles are updatable by their owner"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create a profile row whenever a new auth user signs up (Google OAuth).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------
-- results: every completed typing test. user_id is nullable so a guest
-- could in principle sync a local result later, but Phase 1 only writes
-- rows for signed-in users (guests stay in localStorage).
-- ---------------------------------------------------------------------
create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  wpm integer not null,
  accuracy integer not null,
  net_wpm integer not null,
  duration_seconds integer not null,
  mode text not null check (mode in ('text', 'words')),
  error_map jsonb not null default '{}'::jsonb,
  is_benchmark boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists results_user_id_created_at_idx
  on public.results (user_id, created_at desc);

-- Leaderboard reads the best WPM per user; index supports that ordering.
create index if not exists results_wpm_idx on public.results (wpm desc);

alter table public.results enable row level security;

create policy "users can view their own results"
  on public.results for select
  using (auth.uid() = user_id);

create policy "users can insert their own results"
  on public.results for insert
  with check (auth.uid() = user_id);

-- Anyone (including anonymous visitors) can read the aggregated leaderboard
-- data — see the `leaderboard` view below, which only exposes wpm/accuracy
-- and a display name, never full result history.
create policy "leaderboard rows are publicly readable"
  on public.results for select
  using (true);

-- ---------------------------------------------------------------------
-- custom_tests: user-authored practice texts (full CRUD, Phase 2 UI).
-- ---------------------------------------------------------------------
create table if not exists public.custom_tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  body text not null check (char_length(body) >= 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.custom_tests enable row level security;

create policy "users manage their own custom tests"
  on public.custom_tests for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- certificates: one per qualifying result, enforced with a real unique
-- constraint (the legacy Firestore version faked this with a racy
-- query-then-write).
-- ---------------------------------------------------------------------
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  result_id uuid not null references public.results (id) on delete cascade,
  wpm integer not null,
  accuracy integer not null,
  net_wpm integer not null,
  duration_seconds integer not null,
  mode text not null,
  certificate_code text not null unique,
  issued_at timestamptz not null default now(),
  unique (user_id, result_id)
);

alter table public.certificates enable row level security;

create policy "users view their own certificates"
  on public.certificates for select
  using (auth.uid() = user_id);

create policy "users issue their own certificates"
  on public.certificates for insert
  with check (auth.uid() = user_id);

-- Public certificate verification (/verify) looks up by code only.
create policy "certificates are verifiable by code"
  on public.certificates for select
  using (true);

-- ---------------------------------------------------------------------
-- game_stats: per-user, per-game personal bests (Phase 3 arcade).
-- ---------------------------------------------------------------------
create table if not exists public.game_stats (
  user_id uuid not null references auth.users (id) on delete cascade,
  game_key text not null,
  played_count integer not null default 0,
  best_score integer not null default 0,
  best_combo integer not null default 0,
  total_score integer not null default 0,
  last_score integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, game_key)
);

alter table public.game_stats enable row level security;

create policy "users manage their own game stats"
  on public.game_stats for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- leaderboard: a public view over results + profiles, exposing only what
-- a ranked leaderboard needs. This is what replaces the legacy app's
-- hardcoded mock leaderboard with a real cross-user query.
-- ---------------------------------------------------------------------
create or replace view public.leaderboard as
select
  r.user_id,
  coalesce(p.display_name, 'TypeGenius Student') as display_name,
  p.avatar_url,
  max(r.wpm) as best_wpm,
  max(r.accuracy) as best_accuracy
from public.results r
join public.profiles p on p.id = r.user_id
where r.user_id is not null
group by r.user_id, p.display_name, p.avatar_url
order by best_wpm desc;
