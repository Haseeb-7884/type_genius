-- Blog extras: quick answer, FAQs, noindex, hand-picked related posts and a
-- downloadable file. Additive only (0012 stays untouched). Run once in the
-- Supabase SQL editor. Safe to re-run. Until it is run, the blog keeps working;
-- the editor just asks for this step the first time one of these fields is used.

alter table public.blog_posts
  add column if not exists quick_answer text
    check (quick_answer is null or char_length(quick_answer) <= 400),
  add column if not exists faqs jsonb not null default '[]'::jsonb,
  add column if not exists noindex boolean not null default false,
  add column if not exists related_slugs text[] not null default '{}',
  add column if not exists download_url text,
  add column if not exists download_name text;

-- Make the new columns visible to the API straight away.
notify pgrst, 'reload schema';
