-- ===============================================================
-- Chat addendum: let any authenticated user read active profiles.
-- Why: DM/group picker must list teammates incl. admins, and message
-- joins (sender:profiles) require the joined row to be visible to the
-- caller. Without this, admin senders render as anonymous to employees.
-- ===============================================================

drop policy if exists "profiles_read_active" on public.profiles;
create policy "profiles_read_active"
  on public.profiles for select
  to authenticated
  using (is_active = true);
