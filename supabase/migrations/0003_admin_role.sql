-- Admin role for the Admin Panel (Phase 1 follow-up).
-- Additive only — 0001_init.sql and 0002_profile_typing_hints.sql are
-- already deployed and must never be edited; this is the next numbered
-- migration on top of them. Run once in the Supabase SQL editor (or
-- `supabase db push`), same as the previous two files.

alter table public.profiles
  add column if not exists role text not null default 'user' check (role in ('user', 'admin'));

-- ---------------------------------------------------------------------
-- Lock the role column down so a signed-in user can never promote
-- themselves: the existing "profiles are updatable by their owner" policy
-- (0001_init.sql) allows a user to UPDATE their own row with no column
-- restriction, which would otherwise let anyone run
-- `supabase.from('profiles').update({ role: 'admin' })` from the browser.
--
-- Postgres column-level GRANTs are the right tool here (independent of
-- RLS, which only ever restricts *rows*, never columns). Supabase's
-- project bootstrap grants broad table privileges to `authenticated` by
-- default, so we revoke UPDATE and re-grant it only for the columns the
-- account settings page actually lets a user change. This does not affect
-- the Supabase SQL editor (runs as the table owner) or the service-role
-- key used by the admin panel and scripts/create-admin-user.mjs — both
-- stay able to change `role` freely.
-- ---------------------------------------------------------------------
revoke update on public.profiles from authenticated;

grant update (
  display_name,
  avatar_url,
  theme,
  high_contrast,
  font_size,
  typing_hints,
  sound_enabled
) on public.profiles to authenticated;

-- ---------------------------------------------------------------------
-- Promote the admin account seeded via supabase/seed_admin_user.sql (or
-- the Dashboard / scripts/create-admin-user.mjs). Safe to re-run — it's a
-- no-op once the row already says 'admin'. If you haven't created
-- admin@typegenius.app yet, run seed_admin_user.sql first, then this
-- file (or just re-run this file afterwards — it'll pick the row up).
-- ---------------------------------------------------------------------
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'admin@typegenius.app')
  and role <> 'admin';
