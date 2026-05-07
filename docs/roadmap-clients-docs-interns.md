# Roadmap — Clients, Documents, Interns

Brand name `INTERNNATIONAL GARUDAS` used as document header until logo lands.
PDF engine: `@react-pdf/renderer` (server-side, no headless browser).
Email: existing Hostinger SMTP via `internal@internnationalgarudas.com`.

---

## Phase A — Clients CRM (foundation)

**DB** `supabase/migrations/0009_clients.sql`

```
clients(
  id uuid pk, org_id placeholder for future,
  company_name text not null,
  contact_name text, email citext, phone text,
  website text, address text, gstin text,
  status text check in ('lead','contacted','onboarded','converted','dormant') default 'lead',
  source text, notes text,
  owner_id uuid references profiles on delete set null,
  created_at, updated_at
)
client_contacts(id, client_id fk cascade, name, email, phone, role)
client_notes(id, client_id fk cascade, author_id, body, created_at)
client_followups(
  id, client_id fk cascade, due_at timestamptz,
  title text, status 'open'|'done'|'snoozed',
  assigned_to uuid references profiles, created_by, created_at
)
```

RLS: admins read/write all; employees read own-owned + assigned follow-ups.

**UI** `src/app/admin/clients/`
- `page.tsx` — list with status filter, search, owner filter
- `new/page.tsx` — create form
- `[id]/page.tsx` — detail: overview, contacts, notes timeline, follow-ups, attached documents
- `[id]/edit/page.tsx`

**Server actions** `src/lib/clients/actions.ts`
- createClient, updateClient, deleteClient
- addContact, addNote, createFollowup, completeFollowup

**Dashboard widget** `Upcoming follow-ups (next 7 days)` on `/admin`.

---

## Phase B — Documents engine (Quote / Budgetary Quote / PO / Invoice)

**DB** `supabase/migrations/0010_documents.sql`

```
document_sequences(year int, type text, last_number int, pk(year,type))
documents(
  id uuid pk,
  type text check in ('budgetary_quote','quote','po','invoice'),
  number text unique,            -- e.g. INV-2026-0001
  client_id uuid references clients,
  status 'draft'|'sent'|'accepted'|'rejected'|'paid'|'void',
  issue_date date, valid_until date,
  currency text default 'INR',
  subtotal numeric, tax_total numeric, grand_total numeric,
  notes text, terms text,
  parent_id uuid references documents,  -- quote→PO→invoice chain
  created_by, created_at, updated_at,
  pdf_storage_path text
)
document_items(
  id, document_id fk cascade,
  position int, description text,
  qty numeric, unit text, unit_price numeric,
  tax_rate numeric, line_total numeric
)
```

**Numbering**: server action atomically bumps `document_sequences` row `(year, type)` to allocate next number.

**Difference between Budgetary Quote and Quote**:
- Budgetary Quote: marked "FOR BUDGETARY PURPOSES ONLY — NOT A FORMAL OFFER", typically rougher line items, longer validity.
- Quote: formal, signable, convertible into PO.

**Conversion flow**: Budgetary Quote → Quote → PO → Invoice (each carries `parent_id`).

**PDF** `src/lib/documents/pdf/`
- `DocumentPdf.tsx` — single React-PDF component, branches header/footer copy by `type`
- `render.ts` — `renderToBuffer(<DocumentPdf doc={...} />)`
- Header: `INTERNNATIONAL GARUDAS` wordmark (replaceable with `<Image src=logo>` later), document type, number, dates
- Body: client block, line items table, totals, notes, terms
- Footer: bank details (admin-editable in `app_settings`), signature block

**Settings** `app_settings` single-row table for: company address, GSTIN, bank details, default terms per type, footer text.

**UI** `src/app/admin/documents/`
- `page.tsx` — filterable list (type, status, client, date range)
- `new/page.tsx?type=quote&client=…` — line-item editor with autosave
- `[id]/page.tsx` — preview + actions: Download PDF, Send Email, Mark Sent/Paid, Convert to PO/Invoice
- `[id]/edit/page.tsx`

**Email send** reuse existing SMTP transport; attach PDF buffer; log send to `document_emails(id, document_id, to, subject, sent_at, opened_at?)`.

---

## Phase C — Interns: invite + certificates

**Schema delta** `supabase/migrations/0011_interns.sql`
- Extend `profiles.role` check to include `'intern'`
- New table `intern_profiles(user_id pk fk profiles, start_date, end_date, mentor_id, project_title, college, designation)`

**Invite flow** reuse `inviteTeammate` — add `role` param so admins choose `employee | intern` in invite form. Same magic-link onboarding works (no second flow).

**Certificates** `src/app/admin/certificates/`
- `page.tsx` — list issued certs
- `new/page.tsx` — pick intern, fill duration, project, performance line, issue date
- `[id]/page.tsx` — preview + Download + Email to intern

**DB** `certificates(id, user_id, type 'internship'|'completion', number, issue_date, start_date, end_date, project_title, performance_remark, issued_by, pdf_storage_path)`. Numbering: `IGCERT-YYYY-####`.

**PDF** `src/lib/certificates/CertificatePdf.tsx` — landscape A4, brand wordmark, decorative border, signature lines. Same `@react-pdf/renderer` stack.

---

## Phase D — Email-from-app polish

- Single `src/lib/email/send.ts` wrapping nodemailer transport (already used for invites)
- `email_outbox` table for all outbound mail (audit + retry on failure)
- Templated subject/body per document type and certificate

---

## Build order

1. **A1** clients schema + RLS + list/new/detail UI (no follow-ups yet)
2. **A2** notes + follow-ups + dashboard widget
3. **B1** documents schema + numbering + line-item editor (no PDF yet)
4. **B2** PDF rendering for one type (Quote) end-to-end
5. **B3** other three types share the same component, add conversion flow
6. **B4** email send with PDF attachment + outbox log
7. **C1** intern role + invite + intern_profiles
8. **C2** certificate generator + email
9. **D**  refactor email helpers, add outbox to existing invite/document send paths

Each phase = one PR-sized chunk. Stop after each for review.

## Open questions before coding

1. Currency: INR only, or multi-currency from day one?
2. Tax: single GST rate per line, or split CGST/SGST/IGST?
3. Numbering reset: yearly (`INV-2026-0001`) or running forever?
4. Do interns sign in to the same employee app, or a stripped-down view?
5. Should clients be visible to assigned employees, or admin-only for now?
