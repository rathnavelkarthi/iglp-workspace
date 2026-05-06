-- ============================================================
-- IGLP Workspace — Phase 3: Attendance logs
-- Run in Supabase SQL Editor.
-- ============================================================

create table if not exists public.attendance_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  clock_in timestamptz not null default now(),
  clock_out timestamptz,
  duration_minutes integer generated always as (
    case
      when clock_out is null then null
      else (extract(epoch from (clock_out - clock_in)) / 60)::integer
    end
  ) stored,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_logs_clock_order check (clock_out is null or clock_out > clock_in)
);

create index if not exists attendance_logs_user_day_idx
  on public.attendance_logs (user_id, clock_in desc);

-- Only one open (unclosed) session per user
create unique index if not exists attendance_logs_one_open_per_user
  on public.attendance_logs (user_id)
  where clock_out is null;

-- updated_at trigger
drop trigger if exists attendance_logs_set_updated_at on public.attendance_logs;
create trigger attendance_logs_set_updated_at
  before update on public.attendance_logs
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------
alter table public.attendance_logs enable row level security;

-- Employees read own logs
drop policy if exists "attendance_read_own" on public.attendance_logs;
create policy "attendance_read_own"
  on public.attendance_logs for select
  using (auth.uid() = user_id);

-- Admins read all
drop policy if exists "attendance_read_admin" on public.attendance_logs;
create policy "attendance_read_admin"
  on public.attendance_logs for select
  using (public.is_admin());

-- Employees insert their own clock-in
drop policy if exists "attendance_insert_own" on public.attendance_logs;
create policy "attendance_insert_own"
  on public.attendance_logs for insert
  with check (auth.uid() = user_id);

-- Employees update their own open log (clock out, edit notes)
drop policy if exists "attendance_update_own" on public.attendance_logs;
create policy "attendance_update_own"
  on public.attendance_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Admins update any (edit / correct)
drop policy if exists "attendance_update_admin" on public.attendance_logs;
create policy "attendance_update_admin"
  on public.attendance_logs for update
  using (public.is_admin())
  with check (public.is_admin());

-- Admins delete (audit-trail kept in app layer for MVP)
drop policy if exists "attendance_delete_admin" on public.attendance_logs;
create policy "attendance_delete_admin"
  on public.attendance_logs for delete
  using (public.is_admin());

grant select, insert, update on public.attendance_logs to authenticated;
grant delete on public.attendance_logs to authenticated; -- RLS still enforces admin-only

-- ------------------------------------------------------------
-- Helper view: weekly totals per user (ISO week)
-- ------------------------------------------------------------
create or replace view public.attendance_weekly as
  select
    user_id,
    date_trunc('week', clock_in) as week_start,
    count(*) filter (where clock_out is not null) as sessions,
    coalesce(sum(duration_minutes), 0) as total_minutes
  from public.attendance_logs
  group by user_id, date_trunc('week', clock_in);

grant select on public.attendance_weekly to authenticated;
