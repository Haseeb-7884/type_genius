-- One-time admin account seed for TypeGenius.
--
-- This is NOT a versioned schema migration (see supabase/migrations/ for
-- those, which are safe to replay in every environment). This is
-- environment-specific data — paste it into the Supabase SQL editor for
-- THIS project, once. It's idempotent (skips if the email already exists),
-- so re-running it by accident is harmless.
--
-- Inserting directly into auth.users is not an officially documented
-- Supabase API — the schema has evolved across GoTrue versions, so this is
-- best-effort. If it errors on your project version, the guaranteed
-- fallback is the Dashboard: Authentication -> Users -> Add user -> check
-- "Auto Confirm User". Either way ends with the same result: a signed-in,
-- confirmed account.

do $$
declare
  v_user_id uuid;
  v_email text := 'admin@typegenius.app';
  v_password text := 'admin123';
begin
  if exists (select 1 from auth.users where email = v_email) then
    raise notice 'User % already exists — skipping.', v_email;
    return;
  end if;

  v_user_id := gen_random_uuid();

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    v_user_id,
    'authenticated',
    'authenticated',
    v_email,
    -- If this line errors with "function crypt(...) does not exist", your
    -- project has pgcrypto installed in a non-default schema — replace
    -- crypt(...) / gen_salt(...) below with extensions.crypt(...) /
    -- extensions.gen_salt(...) and re-run.
    crypt(v_password, gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (
    id, provider_id, user_id, identity_data, provider,
    last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(),
    v_user_id::text,
    v_user_id,
    jsonb_build_object('sub', v_user_id::text, 'email', v_email),
    'email',
    now(), now(), now()
  );

  -- profiles gets its row automatically via handle_new_user()
  -- (supabase/migrations/0001_init.sql) — nothing else to do here.
  raise notice 'Created admin user % (id: %)', v_email, v_user_id;
end $$;
