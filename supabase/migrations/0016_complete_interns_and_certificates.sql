-- ============================================================
-- IGLP Workspace — Complete: Interns + Certificates (safe re-run)
-- ============================================================
-- This is a consolidated, corrected version of migrations
-- 0012 + 0014 + 0015. Run this ONE script in the Supabase
-- SQL Editor. It is fully idempotent — safe to re-run.
--
-- What it does, in order:
--  1. Adds 'intern' to the user_role enum (correct fix)
--  2. Drops the broken check constraint added by 0012
--  3. Creates intern_profiles table
--  4. Creates certificate_type enum
--  5. Creates certificate_sequences table
--  6. Creates certificates table + indexes + trigger
--  7. Creates allocate_certificate_number() with SECURITY DEFINER
--  8. Enables RLS + policies on all new tables
--  9. Grants permissions
-- 10. Reloads the PostgREST schema cache
-- ============================================================


-- ── Step 1: Add 'intern' to the user_role enum ──────────────
-- ALTER TYPE … ADD VALUE cannot run inside a transaction block,
-- so we use a DO block to skip it if it already exists.
do $$
begin
  if not exists (
    select 1 from pg_enum
    where enumtypid = 'public.user_role'::regtype
      and enumlabel = 'intern'
  ) then
    alter type public.user_role add value 'intern';
  end if;
end$$;


-- ── Step 2: Remove the broken check constraint from 0012 ────
-- (A check constraint cannot override an enum-typed column;
--  the enum itself is the enforcer.)
do $$
declare
  v_constraint_name text;
begin
  select conname into v_constraint_name
  from pg_constraint
  where conrelid = 'public.profiles'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) ilike '%role%'
  limit 1;

  if v_constraint_name is not null then
    execute format('alter table public.profiles drop constraint %I', v_constraint_name);
  end if;
end$$;

alter table public.profiles drop constraint if exists profiles_role_check;


-- ── Step 3: intern_profiles ──────────────────────────────────
create table if not exists public.intern_profiles (
  user_id        uuid primary key references public.profiles(id) on delete cascade,
  start_date     date,
  end_date       date,
  mentor_id      uuid references public.profiles(id) on delete set null,
  designation    text,
  project_title  text,
  college        text,
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

drop trigger if exists intern_profiles_set_updated_at on public.intern_profiles;
create trigger intern_profiles_set_updated_at
  before update on public.intern_profiles
  for each row execute function public.set_updated_at();

alter table public.intern_profiles enable row level security;

drop policy if exists "intern_profiles_admin_all" on public.intern_profiles;
create policy "intern_profiles_admin_all" on public.intern_profiles
  for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "intern_profiles_self_read" on public.intern_profiles;
create policy "intern_profiles_self_read" on public.intern_profiles
  for select to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.intern_profiles to authenticated;


-- ── Step 4: certificate_type enum ───────────────────────────
do $$
begin
  if not exists (select 1 from pg_type where typname = 'certificate_type') then
    create type public.certificate_type as enum ('internship', 'completion', 'appreciation');
  end if;
end$$;


-- ── Step 5: certificate_sequences ───────────────────────────
create table if not exists public.certificate_sequences (
  year         int primary key,
  last_number  int not null default 0
);


-- ── Step 6: certificates ─────────────────────────────────────
create table if not exists public.certificates (
  id                  uuid primary key default gen_random_uuid(),
  number              text not null unique,
  type                public.certificate_type not null default 'internship',
  user_id             uuid not null references public.profiles(id) on delete cascade,
  issue_date          date not null default current_date,
  start_date          date,
  end_date            date,
  designation         text,
  project_title       text,
  performance_remark  text,
  issued_by           uuid references public.profiles(id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists certificates_user_idx
  on public.certificates (user_id);

create index if not exists certificates_issue_date_idx
  on public.certificates (issue_date desc);

drop trigger if exists certificates_set_updated_at on public.certificates;
create trigger certificates_set_updated_at
  before update on public.certificates
  for each row execute function public.set_updated_at();


-- ── Step 7: allocate_certificate_number() ───────────────────
-- SECURITY DEFINER so the function can write to
-- certificate_sequences even when RLS restricts the caller.
create or replace function public.allocate_certificate_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year int := extract(year from current_date);
  v_next int;
begin
  insert into public.certificate_sequences (year, last_number)
    values (v_year, 1)
    on conflict (year) do update
      set last_number = public.certificate_sequences.last_number + 1
    returning last_number into v_next;

  return 'IGCERT-' || v_year || '-' || lpad(v_next::text, 4, '0');
end;
$$;


-- ── Step 8: RLS + policies ───────────────────────────────────
alter table public.certificates          enable row level security;
alter table public.certificate_sequences enable row level security;

drop policy if exists "certificates_admin_all" on public.certificates;
create policy "certificates_admin_all" on public.certificates
  for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "certificates_self_read" on public.certificates;
create policy "certificates_self_read" on public.certificates
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "certificate_sequences_admin_all" on public.certificate_sequences;
create policy "certificate_sequences_admin_all" on public.certificate_sequences
  for all
  using (public.is_admin())
  with check (public.is_admin());


-- ── Step 9: Grants ───────────────────────────────────────────
grant select, insert, update, delete on public.certificates          to authenticated;
grant select, insert, update, delete on public.certificate_sequences to authenticated;
grant execute on function public.allocate_certificate_number()       to authenticated;


-- ── Step 10: Reload PostgREST schema cache ───────────────────
notify pgrst, 'reload schema';
