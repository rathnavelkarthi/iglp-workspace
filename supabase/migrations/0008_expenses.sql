-- ============================================================
-- IGLP Workspace — Phase 8: Expense tracker
-- Run in Supabase SQL Editor.
-- ============================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'expense_status') then
    create type public.expense_status as enum ('pending', 'approved', 'rejected', 'reimbursed');
  end if;
  if not exists (select 1 from pg_type where typname = 'expense_category') then
    create type public.expense_category as enum (
      'travel',
      'meals',
      'software',
      'hardware',
      'office_supplies',
      'marketing',
      'training',
      'utilities',
      'other'
    );
  end if;
end$$;

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'INR',
  category public.expense_category not null default 'other',
  description text not null,
  expense_date date not null,
  project_tag text,
  receipt_path text,
  receipt_filename text,
  receipt_mime text,
  status public.expense_status not null default 'pending',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists expenses_user_idx on public.expenses (user_id);
create index if not exists expenses_status_idx on public.expenses (status);
create index if not exists expenses_expense_date_idx on public.expenses (expense_date desc);
create index if not exists expenses_created_at_idx on public.expenses (created_at desc);

drop trigger if exists expenses_set_updated_at on public.expenses;
create trigger expenses_set_updated_at
  before update on public.expenses
  for each row execute function public.set_updated_at();

-- Auto-stamp reviewed_at when status leaves pending
create or replace function public.expenses_stamp_reviewed()
returns trigger language plpgsql as $$
begin
  if new.status <> 'pending' and (old.status is null or old.status = 'pending') then
    new.reviewed_at := now();
  end if;
  return new;
end;$$;

drop trigger if exists expenses_stamp_reviewed_trigger on public.expenses;
create trigger expenses_stamp_reviewed_trigger
  before insert or update of status on public.expenses
  for each row execute function public.expenses_stamp_reviewed();

-- ------------------------------------------------------------
-- RLS: employees see/edit own (only while pending), admin sees/edits all
-- ------------------------------------------------------------
alter table public.expenses enable row level security;

drop policy if exists "expenses_read_own" on public.expenses;
create policy "expenses_read_own"
  on public.expenses for select using (auth.uid() = user_id);

drop policy if exists "expenses_read_admin" on public.expenses;
create policy "expenses_read_admin"
  on public.expenses for select using (public.is_admin());

drop policy if exists "expenses_insert_own" on public.expenses;
create policy "expenses_insert_own"
  on public.expenses for insert with check (auth.uid() = user_id);

-- Employee can update only their own pending rows
drop policy if exists "expenses_update_own_pending" on public.expenses;
create policy "expenses_update_own_pending"
  on public.expenses for update
  using (auth.uid() = user_id and status = 'pending')
  with check (auth.uid() = user_id);

-- Admin can update anything
drop policy if exists "expenses_update_admin" on public.expenses;
create policy "expenses_update_admin"
  on public.expenses for update
  using (public.is_admin())
  with check (public.is_admin());

-- Owner (while pending) or admin can delete
drop policy if exists "expenses_delete_own_pending" on public.expenses;
create policy "expenses_delete_own_pending"
  on public.expenses for delete
  using ((auth.uid() = user_id and status = 'pending') or public.is_admin());

grant select, insert, update, delete on public.expenses to authenticated;

-- ------------------------------------------------------------
-- Storage bucket for receipts (private)
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('receipts', 'receipts', false)
  on conflict (id) do nothing;

drop policy if exists "receipts_insert_own" on storage.objects;
create policy "receipts_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "receipts_select_own" on storage.objects;
create policy "receipts_select_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "receipts_select_admin" on storage.objects;
create policy "receipts_select_admin"
  on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and public.is_admin());

drop policy if exists "receipts_delete_own_or_admin" on storage.objects;
create policy "receipts_delete_own_or_admin"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'receipts'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
