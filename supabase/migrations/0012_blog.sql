-- Blog: admin-written posts shown at /blog (and managed at /admin/blog).
-- Additive only: 0001-0011 are already deployed and stay untouched. Run once in
-- the Supabase SQL editor (or `supabase db push`). Safe to re-run.
--
-- Who can do what
--   * Anyone (signed out too) can READ a post once it is published
--     (status = 'published' and published_at is not null and published_at <= now()).
--     Drafts are invisible to the public API.
--   * Nobody can write through the public API: there is no INSERT / UPDATE /
--     DELETE grant and no write policy for anon or authenticated. The admin
--     panel writes with the service-role key (after requireAdmin()), which
--     bypasses RLS, the same way it already does for every other admin screen.

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 90),
  title text not null check (char_length(title) between 3 and 140),
  excerpt text not null default '' check (char_length(excerpt) <= 320),
  body text not null default '',
  cover_image_url text,
  cover_image_alt text,
  category text not null default 'General' check (char_length(category) between 1 and 40),
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  author_id uuid references auth.users (id) on delete set null,
  author_name text not null default 'TypeGenius',
  seo_title text check (seo_title is null or char_length(seo_title) <= 120),
  seo_description text check (seo_description is null or char_length(seo_description) <= 320),
  reading_minutes integer not null default 1 check (reading_minutes >= 1),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blog_posts_published_idx
  on public.blog_posts (published_at desc)
  where status = 'published';

create index if not exists blog_posts_category_idx on public.blog_posts (category);

alter table public.blog_posts enable row level security;

drop policy if exists "published posts are public" on public.blog_posts;
create policy "published posts are public"
  on public.blog_posts
  for select
  to anon, authenticated
  using (status = 'published' and published_at is not null and published_at <= now());

grant usage on schema public to anon, authenticated;
grant select on public.blog_posts to anon, authenticated;
