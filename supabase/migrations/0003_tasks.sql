-- ============================================================
-- IGLP Workspace — Phase 4: Tasks
-- Run in Supabase SQL Editor.
-- ============================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'task_status') then
    create type public.task_status as enum ('todo', 'in_progress', 'review', 'done');
  end if;
  if not exists (select 1 from pg_type where typname = 'task_priority') then
    create type public.task_priority as enum ('low', 'normal', 'high');
  end if;
end$$;

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  assigned_to uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id) on delete set null,
  department public.department,
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'normal',
  due_date date,
  week_of date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_assigned_to_idx on public.tasks (assigned_to);
create index if not exists tasks_week_of_idx on public.tasks (week_of);
create index if not exists tasks_status_idx on public.tasks (status);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- Auto-stamp completed_at when status flips to done
create or replace function public.tasks_stamp_completed()
returns trigger language plpgsql as $$
begin
  if new.status = 'done' and (old.status is null or old.status <> 'done') then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  end if;
  return new;
end;$$;

drop trigger if exists tasks_stamp_completed_trigger on public.tasks;
create trigger tasks_stamp_completed_trigger
  before insert or update of status on public.tasks
  for each row execute function public.tasks_stamp_completed();

-- RLS
alter table public.tasks enable row level security;

drop policy if exists "tasks_read_assignee" on public.tasks;
create policy "tasks_read_assignee"
  on public.tasks for select using (auth.uid() = assigned_to);

drop policy if exists "tasks_read_admin" on public.tasks;
create policy "tasks_read_admin"
  on public.tasks for select using (public.is_admin());

drop policy if exists "tasks_insert_admin" on public.tasks;
create policy "tasks_insert_admin"
  on public.tasks for insert with check (public.is_admin());

-- Assignee can update only status (enforced in app layer; here allow any update on own row, admin will be primary editor)
drop policy if exists "tasks_update_assignee_status" on public.tasks;
create policy "tasks_update_assignee_status"
  on public.tasks for update using (auth.uid() = assigned_to) with check (auth.uid() = assigned_to);

drop policy if exists "tasks_update_admin" on public.tasks;
create policy "tasks_update_admin"
  on public.tasks for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "tasks_delete_admin" on public.tasks;
create policy "tasks_delete_admin"
  on public.tasks for delete using (public.is_admin());

grant select, insert, update, delete on public.tasks to authenticated;
