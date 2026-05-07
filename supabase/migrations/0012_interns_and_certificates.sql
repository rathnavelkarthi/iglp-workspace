-- ============================================================
-- IGLP Workspace — Phase 12: Interns + Certificates
-- Run in Supabase SQL Editor.
-- ============================================================

-- Add 'intern' to the existing role enum on profiles (text column with check constraint)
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

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin', 'employee', 'intern'));

-- ------------------------------------------------------------
-- intern_profiles (1:1 with profiles for users with role='intern')
-- ------------------------------------------------------------
create table if not exists public.intern_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  start_date date,
  end_date date,
  mentor_id uuid references public.profiles(id) on delete set null,
  designation text,
  project_title text,
  college text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists intern_profiles_set_updated_at on public.intern_profiles;
create trigger intern_profiles_set_updated_at
  before update on public.intern_profiles
  for each row execute function public.set_updated_at();

alter table public.intern_profiles enable row level security;

drop policy if exists "intern_profiles_admin_all" on public.intern_profiles;
create policy "intern_profiles_admin_all" on public.intern_profiles
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "intern_profiles_self_read" on public.intern_profiles;
create policy "intern_profiles_self_read" on public.intern_profiles
  for select to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.intern_profiles to authenticated;

-- ------------------------------------------------------------
-- certificates
-- ------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'certificate_type') then
    create type public.certificate_type as enum ('internship', 'completion', 'appreciation');
  end if;
end$$;

create table if not exists public.certificate_sequences (
  year int primary key,
  last_number int not null default 0
);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  type public.certificate_type not null default 'internship',
  user_id uuid not null references public.profiles(id) on delete cascade,
  issue_date date not null default current_date,
  start_date date,
  end_date date,
  designation text,
  project_title text,
  performance_remark text,
  issued_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists certificates_user_idx on public.certificates (user_id);
create index if not exists certificates_issue_date_idx on public.certificates (issue_date desc);

drop trigger if exists certificates_set_updated_at on public.certificates;
create trigger certificates_set_updated_at
  before update on public.certificates
  for each row execute function public.set_updated_at();

create or replace function public.allocate_certificate_number()
returns text language plpgsql as $$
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
end;$$;

alter table public.certificates enable row level security;
alter table public.certificate_sequences enable row level security;

drop policy if exists "certificates_admin_all" on public.certificates;
create policy "certificates_admin_all" on public.certificates
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "certificates_self_read" on public.certificates;
create policy "certificates_self_read" on public.certificates
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "certificate_sequences_admin_all" on public.certificate_sequences;
create policy "certificate_sequences_admin_all" on public.certificate_sequences
  for all using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.certificates to authenticated;
grant select, insert, update, delete on public.certificate_sequences to authenticated;
grant execute on function public.allocate_certificate_number() to authenticated;
