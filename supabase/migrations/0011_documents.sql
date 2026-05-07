-- ============================================================
-- IGLP Workspace — Phase 11: Documents (Quote / Budgetary / PO / Invoice)
-- Run in Supabase SQL Editor.
-- ============================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'document_type') then
    create type public.document_type as enum (
      'budgetary_quote', 'quote', 'po', 'invoice'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'document_status') then
    create type public.document_status as enum (
      'draft', 'sent', 'accepted', 'rejected', 'paid', 'void'
    );
  end if;
end$$;

-- ------------------------------------------------------------
-- app_settings (single-row company info, used in PDF header/footer)
-- ------------------------------------------------------------
create table if not exists public.app_settings (
  id boolean primary key default true check (id),
  company_name text not null default 'INTERNNATIONAL GARUDAS',
  company_address text,
  company_email text,
  company_phone text,
  company_website text,
  gstin text,
  pan text,
  bank_name text,
  bank_account_no text,
  bank_ifsc text,
  bank_branch text,
  default_terms_quote text,
  default_terms_invoice text,
  default_terms_po text,
  default_terms_budgetary_quote text,
  signature_name text,
  signature_designation text,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id) values (true) on conflict do nothing;

drop trigger if exists app_settings_set_updated_at on public.app_settings;
create trigger app_settings_set_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- document_sequences (atomic per-year per-type counter)
-- ------------------------------------------------------------
create table if not exists public.document_sequences (
  year int not null,
  type public.document_type not null,
  last_number int not null default 0,
  primary key (year, type)
);

-- ------------------------------------------------------------
-- documents
-- ------------------------------------------------------------
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  type public.document_type not null,
  number text not null unique,
  client_id uuid not null references public.clients(id) on delete restrict,
  status public.document_status not null default 'draft',
  issue_date date not null default current_date,
  valid_until date,
  currency text not null default 'INR',
  subtotal numeric(14,2) not null default 0,
  tax_total numeric(14,2) not null default 0,
  grand_total numeric(14,2) not null default 0,
  notes text,
  terms text,
  parent_id uuid references public.documents(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists documents_client_idx on public.documents (client_id, issue_date desc);
create index if not exists documents_type_status_idx on public.documents (type, status);
create index if not exists documents_issue_date_idx on public.documents (issue_date desc);

drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- document_items (line items)
-- ------------------------------------------------------------
create table if not exists public.document_items (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  position int not null default 0,
  description text not null,
  qty numeric(14,3) not null default 1,
  unit text,
  unit_price numeric(14,2) not null default 0,
  -- single combined GST rate (%); split CGST/SGST/IGST handled at render time based on client GSTIN state
  tax_rate numeric(5,2) not null default 0,
  line_total numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists document_items_doc_idx
  on public.document_items (document_id, position);

-- ------------------------------------------------------------
-- document_emails (audit trail of outbound mail)
-- ------------------------------------------------------------
create table if not exists public.document_emails (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  to_email text not null,
  subject text,
  message_id text,
  sent_at timestamptz not null default now(),
  sent_by uuid references public.profiles(id) on delete set null,
  error text
);

create index if not exists document_emails_doc_idx
  on public.document_emails (document_id, sent_at desc);

-- ------------------------------------------------------------
-- Atomic numbering function
-- ------------------------------------------------------------
create or replace function public.allocate_document_number(p_type public.document_type)
returns text language plpgsql as $$
declare
  v_year int := extract(year from current_date);
  v_next int;
  v_prefix text;
begin
  insert into public.document_sequences (year, type, last_number)
    values (v_year, p_type, 1)
    on conflict (year, type) do update
      set last_number = public.document_sequences.last_number + 1
    returning last_number into v_next;

  v_prefix := case p_type
    when 'invoice'          then 'INV'
    when 'quote'            then 'QT'
    when 'budgetary_quote'  then 'BQ'
    when 'po'               then 'PO'
  end;

  return v_prefix || '-' || v_year || '-' || lpad(v_next::text, 4, '0');
end;$$;

-- ------------------------------------------------------------
-- RLS — admin only
-- ------------------------------------------------------------
alter table public.app_settings enable row level security;
alter table public.documents enable row level security;
alter table public.document_items enable row level security;
alter table public.document_emails enable row level security;
alter table public.document_sequences enable row level security;

drop policy if exists "app_settings_admin_all" on public.app_settings;
create policy "app_settings_admin_all" on public.app_settings
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "app_settings_authed_read" on public.app_settings;
create policy "app_settings_authed_read" on public.app_settings
  for select to authenticated using (true);

drop policy if exists "documents_admin_all" on public.documents;
create policy "documents_admin_all" on public.documents
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "document_items_admin_all" on public.document_items;
create policy "document_items_admin_all" on public.document_items
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "document_emails_admin_all" on public.document_emails;
create policy "document_emails_admin_all" on public.document_emails
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "document_sequences_admin_all" on public.document_sequences;
create policy "document_sequences_admin_all" on public.document_sequences
  for all using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.app_settings to authenticated;
grant select, insert, update, delete on public.documents to authenticated;
grant select, insert, update, delete on public.document_items to authenticated;
grant select, insert, update, delete on public.document_emails to authenticated;
grant select, insert, update, delete on public.document_sequences to authenticated;
grant execute on function public.allocate_document_number(public.document_type) to authenticated;
