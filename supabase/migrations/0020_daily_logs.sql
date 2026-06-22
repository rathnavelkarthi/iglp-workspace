-- ============================================================
-- IGLP Workspace — Daily Journal (work logs)
-- Each user writes one entry per day describing what they did.
-- Admins can read every user's journal. Users read/write only their own.
-- Run in Supabase SQL Editor.
-- ============================================================

create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null default current_date,
  content text not null,
  hours numeric(4,2),
  mood text check (mood in ('great', 'good', 'okay', 'tough') or mood is null),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create index if not exists daily_logs_user_id_idx on public.daily_logs (user_id);
create index if not exists daily_logs_log_date_idx on public.daily_logs (log_date desc);
create index if not exists daily_logs_user_date_idx on public.daily_logs (user_id, log_date desc);

drop trigger if exists daily_logs_set_updated_at on public.daily_logs;
create trigger daily_logs_set_updated_at
  before update on public.daily_logs
  for each row execute function public.set_updated_at();

-- RLS
alter table public.daily_logs enable row level security;

drop policy if exists "daily_logs_read_own" on public.daily_logs;
create policy "daily_logs_read_own"
  on public.daily_logs for select using (auth.uid() = user_id);

drop policy if exists "daily_logs_read_admin" on public.daily_logs;
create policy "daily_logs_read_admin"
  on public.daily_logs for select using (public.is_admin());

drop policy if exists "daily_logs_insert_own" on public.daily_logs;
create policy "daily_logs_insert_own"
  on public.daily_logs for insert with check (auth.uid() = user_id);

drop policy if exists "daily_logs_update_own" on public.daily_logs;
create policy "daily_logs_update_own"
  on public.daily_logs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "daily_logs_delete_own" on public.daily_logs;
create policy "daily_logs_delete_own"
  on public.daily_logs for delete using (auth.uid() = user_id);

drop policy if exists "daily_logs_delete_admin" on public.daily_logs;
create policy "daily_logs_delete_admin"
  on public.daily_logs for delete using (public.is_admin());

grant select, insert, update, delete on public.daily_logs to authenticated;
