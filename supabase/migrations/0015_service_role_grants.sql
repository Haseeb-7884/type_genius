-- 0015_service_role_grants.sql
--
-- Fixes "permission denied for table certificates" (and the same error on
-- results, custom_tests, game_stats, profiles, blog_posts, analytics_events ...)
-- on every /admin page and in Site Health.
--
-- Why: the admin panel reads the database with the service_role key, which
-- skips Row Level Security but NOT table privileges. Supabase used to grant
-- service_role everything on new public tables automatically; newer projects
-- (and existing ones since the 2026 Data API change) no longer do. The earlier
-- migrations only granted anon / authenticated (0004_grants.sql), so
-- service_role was left without access.
--
-- service_role is the server-only key (never sent to the browser), so giving it
-- full access to the public schema is the normal Supabase setup. Nothing here
-- widens what anon or authenticated (the public site) can do.
--
-- Safe to run more than once. Run it in the Supabase SQL editor.

grant usage on schema public to service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Tables, sequences and functions you create later get the same access.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
