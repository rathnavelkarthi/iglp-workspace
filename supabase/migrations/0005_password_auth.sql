-- ============================================================
-- IGLP Workspace — Phase 9: Password-based auth for employees
-- Admin uses magic-link for first login only.
-- Invited employees click invite link → set password → login with password.
-- ============================================================

-- Track whether a user has set their password
alter table public.profiles
  add column if not exists password_set boolean not null default false;

-- Promote the bootstrap admin
update public.profiles
   set role = 'admin'
 where email = 'rathnavelkarthi1@gmail.com';

-- If the admin row doesn't exist yet (user hasn't signed in),
-- we still need to ensure they get admin on first sign-in.
-- Update the trigger to recognise this email as admin.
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

  -- Bootstrap admin by email
  if new.email = 'rathnavelkarthi1@gmail.com' then
    invited_role := 'admin';
  end if;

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
