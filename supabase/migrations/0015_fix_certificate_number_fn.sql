-- ============================================================
-- IGLP Workspace — Fix: allocate_certificate_number()
-- ============================================================
-- Two problems fixed here:
-- 1. The function may not be present in the PostgREST schema
--    cache (or may not have been created at all if 0012 failed).
--    We recreate it with CREATE OR REPLACE so it is always
--    present after this migration runs.
-- 2. certificate_sequences has RLS enabled with only an admin
--    policy. Without SECURITY DEFINER the function runs as the
--    calling user and is blocked by RLS. SECURITY DEFINER makes
--    it run as the function owner (postgres / service role) so
--    it can always insert/update the sequence row.
-- ============================================================

-- Ensure the sequences table exists (idempotent).
create table if not exists public.certificate_sequences (
  year int primary key,
  last_number int not null default 0
);

-- Re-create the function with SECURITY DEFINER.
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

-- Grant execute to authenticated users.
grant execute on function public.allocate_certificate_number() to authenticated;

-- Tell PostgREST to reload its schema cache immediately.
notify pgrst, 'reload schema';
