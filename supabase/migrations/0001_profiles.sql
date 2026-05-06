-- ============================================================
-- IGLP Workspace — Phase 2: Profiles & RLS
-- Run this in Supabase SQL Editor:
--   https://supabase.com/dashboard/project/_/sql/new
-- ============================================================

-- Enum: departments we staff
do $$
begin
  if not exists (select 1 from pg_type where typname = 'department') then
    create type public.department as enum (
      'web-dev',
      'app-dev',
      'research',
      'smm-analysis',
      'smm-marketing',
      'digital-marketing',
      'operations'
    );
  end if;
end$$;

-- Enum: role
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('admin', 'employee');
  end if;
end$$;

-- ------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  role public.user_role not null default 'employee',
  department public.department,
  avatar_url text,
  invited_by uuid references public.profiles(id) on delete set null,
  invited_at timestamptz,
  last_sign_in_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_department_idx on public.profiles (department);

-- Keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- Auto-create profile on signup
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  dept public.department;
  invited_role public.user_role;
begin
  -- Read optional invite metadata set via admin.inviteUserByEmail
  begin
    dept := (new.raw_user_meta_data ->> 'department')::public.department;
  exception when others then
    dept := null;
  end;

  begin
    invited_role := coalesce(
      (new.raw_user_meta_data ->> 'role')::public.user_role,
      'employee'::public.user_role
    );
  exception when others then
    invited_role := 'employee';
  end;

  insert into public.profiles (id, email, full_name, role, department, invited_at)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    invited_role,
    dept,
    now()
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Track last sign-in
create or replace function public.handle_user_sign_in()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.last_sign_in_at is distinct from old.last_sign_in_at then
    update public.profiles
       set last_sign_in_at = new.last_sign_in_at
     where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_signed_in on auth.users;
create trigger on_auth_user_signed_in
  after update on auth.users
  for each row execute function public.handle_user_sign_in();

-- ------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------
alter table public.profiles enable row level security;

-- Helper: is the current session an admin?
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
     where id = auth.uid() and role = 'admin' and is_active = true
  );
$$;

-- Read own profile
drop policy if exists "profiles_read_own" on public.profiles;
create policy "profiles_read_own"
  on public.profiles for select
  using (auth.uid() = id);

-- Admins read everyone
drop policy if exists "profiles_read_admin" on public.profiles;
create policy "profiles_read_admin"
  on public.profiles for select
  using (public.is_admin());

-- Update own profile (NOT role — enforced via check)
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    -- Prevent non-admins from self-promoting by preserving current role
    and role = (select role from public.profiles where id = auth.uid())
  );

-- Admins update anyone (including role)
drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- Inserts happen via trigger / service role only. No client insert policy.
-- Deletes happen via admin path / cascade only. No client delete policy.

-- ------------------------------------------------------------
-- Grants
-- ------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;
