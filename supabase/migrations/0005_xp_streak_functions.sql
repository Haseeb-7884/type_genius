-- Account-Wide XP & Level System (Phase 1 follow-up — see src/lib/xp for
-- the shared XP formula and level table these numbers feed).
-- Additive only — 0001-0004 are already deployed and stay untouched.
--
-- `xp`, `streak_count` and `last_practiced_at` are deliberately NOT in the
-- column-level UPDATE grant added by 0003_admin_role.sql (a signed-in user
-- can only update display_name/avatar_url/theme/high_contrast/font_size/
-- typing_hints/sound_enabled directly via `.update()`) — same lockdown as
-- the `role` column, so a client can't just inflate its own XP or streak
-- with a raw profiles update. These two functions are the only sanctioned
-- way to move those columns from client code: `security definer` (same
-- pattern as handle_new_user() in 0001_init.sql) lets them write the locked
-- columns, and both read auth.uid() internally rather than accepting a
-- target user id parameter, so a caller can only ever affect their own row
-- no matter what gets passed in.

create or replace function public.increment_profile_xp(p_xp_delta integer)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if p_xp_delta is null or p_xp_delta = 0 or auth.uid() is null then
    return;
  end if;
  update public.profiles
  set xp = greatest(0, xp + p_xp_delta)
  where id = auth.uid();
end;
$$;

-- Called once per completed typing test (not per arcade game play — a
-- "practice day" keeps the same meaning the original dashboard streak
-- calculation gave it: any typing test taken that day). Advances
-- streak_count by the calendar-day gap since last_practiced_at, in UTC:
-- same day again -> no change (just refresh the timestamp), exactly one
-- day later -> +1, any bigger gap (or the very first practice) -> resets
-- to 1.
create or replace function public.record_practice_activity()
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_last_date date;
  v_today date := (now() at time zone 'utc')::date;
begin
  if auth.uid() is null then
    return;
  end if;

  select (last_practiced_at at time zone 'utc')::date into v_last_date
  from public.profiles
  where id = auth.uid();

  if v_last_date is null or v_last_date < v_today - 1 then
    update public.profiles set streak_count = 1, last_practiced_at = now() where id = auth.uid();
  elsif v_last_date = v_today - 1 then
    update public.profiles set streak_count = streak_count + 1, last_practiced_at = now() where id = auth.uid();
  else
    update public.profiles set last_practiced_at = now() where id = auth.uid();
  end if;
end;
$$;

-- Postgres grants EXECUTE on new functions to PUBLIC by default; lock that
-- down explicitly and only allow signed-in callers (both functions already
-- no-op safely when auth.uid() is null, but this keeps the intent explicit
-- and matches the rest of this project's grant hygiene, e.g. 0004_grants.sql).
revoke all on function public.increment_profile_xp(integer) from public;
revoke all on function public.record_practice_activity() from public;
grant execute on function public.increment_profile_xp(integer) to authenticated;
grant execute on function public.record_practice_activity() to authenticated;
