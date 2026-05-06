-- ============================================================
-- IGLP Workspace — Research & Media Studio tables
-- ============================================================

-- ------------------------------------------------------------
-- Research saves
-- ------------------------------------------------------------
create table if not exists public.research (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  url text,
  query text,
  content text not null,
  summary text,
  saved_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists research_saved_by_idx on public.research (saved_by);

alter table public.research enable row level security;

drop policy if exists "research_read_own" on public.research;
create policy "research_read_own"
  on public.research for select using (auth.uid() = saved_by);

drop policy if exists "research_read_admin" on public.research;
create policy "research_read_admin"
  on public.research for select using (public.is_admin());

drop policy if exists "research_insert_own" on public.research;
create policy "research_insert_own"
  on public.research for insert with check (auth.uid() = saved_by);

drop policy if exists "research_delete_own" on public.research;
create policy "research_delete_own"
  on public.research for delete using (auth.uid() = saved_by);

drop policy if exists "research_delete_admin" on public.research;
create policy "research_delete_admin"
  on public.research for delete using (public.is_admin());

grant select, insert, delete on public.research to authenticated;

-- ------------------------------------------------------------
-- Media batches
-- ------------------------------------------------------------
create table if not exists public.media_batches (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  schedule_type text check (schedule_type in ('weekly', 'monthly', 'one-time')) default 'one-time',
  total_images int not null default 1,
  completed_images int not null default 0,
  status text default 'pending' check (status in ('pending', 'generating', 'done', 'failed')),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.media_batches enable row level security;

drop policy if exists "batches_read_own" on public.media_batches;
create policy "batches_read_own"
  on public.media_batches for select using (auth.uid() = created_by);

drop policy if exists "batches_read_admin" on public.media_batches;
create policy "batches_read_admin"
  on public.media_batches for select using (public.is_admin());

drop policy if exists "batches_insert_own" on public.media_batches;
create policy "batches_insert_own"
  on public.media_batches for insert with check (auth.uid() = created_by);

drop policy if exists "batches_update_own" on public.media_batches;
create policy "batches_update_own"
  on public.media_batches for update using (auth.uid() = created_by);

grant select, insert, update on public.media_batches to authenticated;

-- ------------------------------------------------------------
-- Generated media
-- ------------------------------------------------------------
create table if not exists public.generated_media (
  id uuid primary key default gen_random_uuid(),
  prompt text not null,
  negative_prompt text,
  aspect_ratio text not null default '1:1',
  model text not null default 'gemini',
  storage_path text not null,
  filename text not null,
  size_bytes bigint,
  reference_image_path text,
  research_id uuid references public.research(id) on delete set null,
  copy_text text,
  batch_id uuid references public.media_batches(id) on delete set null,
  generated_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists gen_media_generated_by_idx on public.generated_media (generated_by);
create index if not exists gen_media_batch_idx on public.generated_media (batch_id);

alter table public.generated_media enable row level security;

drop policy if exists "gen_media_read_own" on public.generated_media;
create policy "gen_media_read_own"
  on public.generated_media for select using (auth.uid() = generated_by);

drop policy if exists "gen_media_read_admin" on public.generated_media;
create policy "gen_media_read_admin"
  on public.generated_media for select using (public.is_admin());

drop policy if exists "gen_media_insert_own" on public.generated_media;
create policy "gen_media_insert_own"
  on public.generated_media for insert with check (auth.uid() = generated_by);

drop policy if exists "gen_media_delete_own" on public.generated_media;
create policy "gen_media_delete_own"
  on public.generated_media for delete using (auth.uid() = generated_by);

drop policy if exists "gen_media_delete_admin" on public.generated_media;
create policy "gen_media_delete_admin"
  on public.generated_media for delete using (public.is_admin());

grant select, insert, delete on public.generated_media to authenticated;

-- ------------------------------------------------------------
-- Storage bucket for generated media
-- ------------------------------------------------------------
-- Run in Supabase dashboard: create private bucket "generated-media"
-- Or via SQL:
insert into storage.buckets (id, name, public)
values ('generated-media', 'generated-media', false)
on conflict (id) do nothing;
