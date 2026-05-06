-- ============================================================
-- IGLP Workspace — Phase 7: Polish & Power Features
-- Adds: roles, events (calendar), research_reports, products bucket
-- Run in Supabase SQL Editor.
-- ============================================================

-- ------------------------------------------------------------
-- roles (admin-editable position labels)
-- ------------------------------------------------------------
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);

-- Seed default roles (idempotent)
insert into public.roles (name, description) values
  ('admin', 'Full administrator'),
  ('social-media-analyst', 'Social media analyst'),
  ('intern', 'Intern'),
  ('copy-analyst', 'Copy analyst'),
  ('media-analyst', 'Media analyst')
on conflict (name) do nothing;

-- Link profiles → roles (display label). profiles.role stays as permission gate.
alter table public.profiles
  add column if not exists role_id uuid references public.roles(id) on delete set null;

alter table public.roles enable row level security;

drop policy if exists "roles_read_all" on public.roles;
create policy "roles_read_all"
  on public.roles for select using (auth.uid() is not null);

drop policy if exists "roles_write_admin" on public.roles;
create policy "roles_write_admin"
  on public.roles for all using (public.is_admin()) with check (public.is_admin());

grant select on public.roles to authenticated;
grant insert, update, delete on public.roles to authenticated;

-- ------------------------------------------------------------
-- events (calendar)
-- ------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text,
  attendee_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists events_starts_at_idx on public.events (starts_at);
create index if not exists events_created_by_idx on public.events (created_by);

alter table public.events enable row level security;

drop policy if exists "events_read_own_or_attendee" on public.events;
create policy "events_read_own_or_attendee"
  on public.events for select using (
    auth.uid() = created_by
    or auth.uid() = any(attendee_ids)
    or public.is_admin()
  );

drop policy if exists "events_insert_any_user" on public.events;
create policy "events_insert_any_user"
  on public.events for insert with check (auth.uid() = created_by);

drop policy if exists "events_update_owner_or_admin" on public.events;
create policy "events_update_owner_or_admin"
  on public.events for update using (auth.uid() = created_by or public.is_admin())
  with check (auth.uid() = created_by or public.is_admin());

drop policy if exists "events_delete_owner_or_admin" on public.events;
create policy "events_delete_owner_or_admin"
  on public.events for delete using (auth.uid() = created_by or public.is_admin());

grant select, insert, update, delete on public.events to authenticated;

-- Auto-update updated_at
create or replace function public.events_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists events_touch_updated_at on public.events;
create trigger events_touch_updated_at
  before update on public.events
  for each row execute function public.events_touch_updated_at();

-- ------------------------------------------------------------
-- research_reports (persisted deep-research / full-report output)
-- ------------------------------------------------------------
create table if not exists public.research_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  query text not null,
  mode text not null check (mode in ('quick', 'deep', 'report')),
  report_markdown text not null,
  sources jsonb not null default '[]'::jsonb,
  images jsonb not null default '[]'::jsonb,
  seo jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists research_reports_user_idx on public.research_reports (user_id);
create index if not exists research_reports_created_at_idx on public.research_reports (created_at desc);

alter table public.research_reports enable row level security;

drop policy if exists "reports_read_own" on public.research_reports;
create policy "reports_read_own"
  on public.research_reports for select using (auth.uid() = user_id);

drop policy if exists "reports_read_admin" on public.research_reports;
create policy "reports_read_admin"
  on public.research_reports for select using (public.is_admin());

drop policy if exists "reports_insert_own" on public.research_reports;
create policy "reports_insert_own"
  on public.research_reports for insert with check (auth.uid() = user_id);

drop policy if exists "reports_delete_own" on public.research_reports;
create policy "reports_delete_own"
  on public.research_reports for delete using (auth.uid() = user_id or public.is_admin());

grant select, insert, delete on public.research_reports to authenticated;

-- ------------------------------------------------------------
-- products (product images + metadata)
-- ------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  storage_path text not null,
  filename text not null,
  mime_type text,
  size_bytes bigint,
  created_at timestamptz not null default now()
);

create index if not exists products_uploaded_by_idx on public.products (uploaded_by);
create index if not exists products_created_at_idx on public.products (created_at desc);

alter table public.products enable row level security;

drop policy if exists "products_read_all_auth" on public.products;
create policy "products_read_all_auth"
  on public.products for select using (auth.uid() is not null);

drop policy if exists "products_insert_own" on public.products;
create policy "products_insert_own"
  on public.products for insert with check (auth.uid() = uploaded_by);

drop policy if exists "products_delete_own_or_admin" on public.products;
create policy "products_delete_own_or_admin"
  on public.products for delete using (auth.uid() = uploaded_by or public.is_admin());

grant select, insert, delete on public.products to authenticated;

-- Storage bucket for product images
insert into storage.buckets (id, name, public) values ('products', 'products', false)
  on conflict (id) do nothing;

drop policy if exists "products_bucket_read_auth" on storage.objects;
create policy "products_bucket_read_auth"
  on storage.objects for select
  using (bucket_id = 'products' and auth.uid() is not null);

drop policy if exists "products_bucket_insert_own" on storage.objects;
create policy "products_bucket_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'products'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "products_bucket_delete_own_or_admin" on storage.objects;
create policy "products_bucket_delete_own_or_admin"
  on storage.objects for delete
  using (
    bucket_id = 'products'
    and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin())
  );
