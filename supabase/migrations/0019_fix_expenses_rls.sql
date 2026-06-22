-- ============================================================
-- Fix: Missing admin RLS policies for expenses & receipts
-- Root cause: 0008_expenses.sql only had an employee insert
-- policy (auth.uid() = user_id) — admins inserting on behalf
-- of another employee were blocked because their uid ≠ user_id.
-- ============================================================

-- ── Expenses table ──────────────────────────────────────────

-- Admin can INSERT an expense for any employee
drop policy if exists "expenses_insert_admin" on public.expenses;
create policy "expenses_insert_admin"
  on public.expenses for insert
  with check (public.is_admin());

-- Re-create employee insert policy (idempotent, keeps spelling)
drop policy if exists "expenses_insert_own" on public.expenses;
create policy "expenses_insert_own"
  on public.expenses for insert
  with check (auth.uid() = user_id);

-- ── Receipts storage bucket ──────────────────────────────────

-- Admin can upload receipts to any user's folder
drop policy if exists "receipts_insert_admin" on storage.objects;
create policy "receipts_insert_admin"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and public.is_admin()
  );

-- Admin can select/download any receipt (re-create for completeness)
drop policy if exists "receipts_select_admin" on storage.objects;
create policy "receipts_select_admin"
  on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and public.is_admin());

-- Admin can delete any receipt
drop policy if exists "receipts_delete_admin" on storage.objects;
create policy "receipts_delete_admin"
  on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and public.is_admin());
