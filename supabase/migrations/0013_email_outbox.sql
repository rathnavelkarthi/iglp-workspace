-- ============================================================
-- IGLP Workspace — Phase 13: Email Outbox & Audit
-- ============================================================

create type public.email_status as enum ('pending', 'sent', 'failed');

create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  subject text not null,
  body_text text,
  body_html text,
  status public.email_status not null default 'pending',
  error text,
  message_id text,
  metadata jsonb default '{}'::jsonb, -- store things like { type: 'invite', userId: '...' }
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists email_outbox_status_idx on public.email_outbox (status, created_at desc);
create index if not exists email_outbox_to_idx on public.email_outbox (to_email);

alter table public.email_outbox enable row level security;

-- Admin can see all outbound mail
create policy "email_outbox_admin_all" on public.email_outbox
  for all using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.email_outbox to authenticated;
