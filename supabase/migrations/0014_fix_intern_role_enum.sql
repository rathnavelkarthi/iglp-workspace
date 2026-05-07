-- ============================================================
-- IGLP Workspace — Fix: Add 'intern' to user_role enum
-- ============================================================
-- The 0012 migration attempted to support 'intern' via a CHECK
-- constraint, but the `role` column is typed as the enum
-- public.user_role, so PostgreSQL still rejects any value not
-- present in the enum itself. This migration adds 'intern' to
-- the enum type directly, which is the only correct fix.
-- ============================================================

-- ALTER TYPE ... ADD VALUE cannot run inside a transaction that
-- has already modified the enum. Run it as a standalone statement.
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'intern';

-- Drop the now-redundant check constraint added by 0012 (if it exists).
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;
