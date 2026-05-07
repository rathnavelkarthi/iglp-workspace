-- ============================================================
-- IGLP Workspace — Phase 10: Clients CRM
-- Run in Supabase SQL Editor.
-- ============================================================

create extension if not exists pg_trgm;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'client_status') then
    create type public.client_status as enum (
      'lead', 'contacted', 'onboarded', 'converted', 'dormant'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'followup_status') then
    create type public.followup_status as enum ('open', 'done', 'snoozed');
  end if;
end$$;

-- ------------------------------------------------------------
-- clients
-- ------------------------------------------------------------
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_name text,
  email text,
  phone text,
  website text,
  address text,
  gstin text,
  status public.client_status not null default 'lead',
  source text,
  notes text,
  owner_id uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists clients_status_idx on public.clients (status);
create index if not exists clients_owner_idx on public.clients (owner_id);
create index if not exists clients_created_at_idx on public.clients (created_at desc);
create index if not exists clients_company_trgm_idx
  on public.clients using gin (company_name gin_trgm_ops);

drop trigger if exists clients_set_updated_at on public.clients;
create trigger clients_set_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- client_contacts (multiple POCs per client)
-- ------------------------------------------------------------
create table if not exists public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  name text not null,
  role text,
  email text,
  phone text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists client_contacts_client_idx on public.client_contacts (client_id);

-- ------------------------------------------------------------
-- client_notes (timeline)
-- ------------------------------------------------------------
create table if not exists public.client_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists client_notes_client_idx on public.client_notes (client_id, created_at desc);

-- ------------------------------------------------------------
-- client_followups (reminders / tasks scoped to a client)
-- ------------------------------------------------------------
create table if not exists public.client_followups (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  title text not null,
  body text,
  due_at timestamptz not null,
  status public.followup_status not null default 'open',
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists client_followups_due_idx
  on public.client_followups (due_at) where status = 'open';
create index if not exists client_followups_client_idx
  on public.client_followups (client_id, due_at);
create index if not exists client_followups_assigned_idx
  on public.client_followups (assigned_to) where status = 'open';

drop trigger if exists client_followups_set_updated_at on public.client_followups;
create trigger client_followups_set_updated_at
  before update on public.client_followups
  for each row execute function public.set_updated_at();

-- Auto-stamp completed_at when followup is marked done
create or replace function public.client_followups_stamp_completed()
returns trigger language plpgsql as $$
begin
  if new.status = 'done' and (old.status is null or old.status <> 'done') then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  end if;
  return new;
end;$$;

drop trigger if exists client_followups_stamp_completed_trigger on public.client_followups;
create trigger client_followups_stamp_completed_trigger
  before insert or update of status on public.client_followups
  for each row execute function public.client_followups_stamp_completed();

-- ------------------------------------------------------------
-- RLS: admin-only for now (we'll widen to assigned employees later)
-- ------------------------------------------------------------
alter table public.clients enable row level security;
alter table public.client_contacts enable row level security;
alter table public.client_notes enable row level security;
alter table public.client_followups enable row level security;

-- clients
drop policy if exists "clients_admin_all" on public.clients;
create policy "clients_admin_all"
  on public.clients for all
  using (public.is_admin())
  with check (public.is_admin());

-- contacts
drop policy if exists "client_contacts_admin_all" on public.client_contacts;
create policy "client_contacts_admin_all"
  on public.client_contacts for all
  using (public.is_admin())
  with check (public.is_admin());

-- notes
drop policy if exists "client_notes_admin_all" on public.client_notes;
create policy "client_notes_admin_all"
  on public.client_notes for all
  using (public.is_admin())
  with check (public.is_admin());

-- followups: admin all + assignee can read/update their own
drop policy if exists "client_followups_admin_all" on public.client_followups;
create policy "client_followups_admin_all"
  on public.client_followups for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "client_followups_assignee_read" on public.client_followups;
create policy "client_followups_assignee_read"
  on public.client_followups for select
  using (auth.uid() = assigned_to);

drop policy if exists "client_followups_assignee_update" on public.client_followups;
create policy "client_followups_assignee_update"
  on public.client_followups for update
  using (auth.uid() = assigned_to)
  with check (auth.uid() = assigned_to);

grant select, insert, update, delete on public.clients to authenticated;
grant select, insert, update, delete on public.client_contacts to authenticated;
grant select, insert, update, delete on public.client_notes to authenticated;
grant select, insert, update, delete on public.client_followups to authenticated;
