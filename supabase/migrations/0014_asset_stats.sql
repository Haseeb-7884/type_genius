-- TypeGenius 0014: storage statistics for the admin "Asset Management" page.
--
-- Optional: the page works without it and then shows row counts only. With it
-- the page also shows the database size, the size of each table and the file
-- count and size of every Supabase Storage bucket.
--
-- Only the service role (the admin panel's server code) can run it. Safe to
-- run more than once.

create or replace function public.admin_storage_stats()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  buckets jsonb := '[]'::jsonb;
  tables jsonb := '[]'::jsonb;
begin
  -- Supabase Storage lives in the "storage" schema; a plain Postgres database has none.
  begin
    execute $q$
      select coalesce(jsonb_agg(jsonb_build_object('name', bucket_id, 'objects', n, 'bytes', b) order by b desc), '[]'::jsonb)
      from (
        select bucket_id, count(*)::bigint as n, coalesce(sum((metadata->>'size')::bigint), 0)::bigint as b
        from storage.objects
        group by bucket_id
      ) s
    $q$ into buckets;
  exception when others then
    buckets := '[]'::jsonb;
  end;

  select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'bytes', t.bytes) order by t.bytes desc), '[]'::jsonb)
    into tables
  from (
    select c.relname::text as name, pg_total_relation_size(c.oid)::bigint as bytes
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
    order by pg_total_relation_size(c.oid) desc
    limit 12
  ) t;

  return jsonb_build_object(
    'db_bytes', pg_database_size(current_database())::bigint,
    'buckets', buckets,
    'tables', tables
  );
end;
$$;

revoke all on function public.admin_storage_stats() from public, anon, authenticated;
grant execute on function public.admin_storage_stats() to service_role;
