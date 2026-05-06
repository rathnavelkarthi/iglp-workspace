# HR Onboarding & KYC — Design Spec

**Date:** 2026-05-06
**Status:** Approved for implementation
**Owner:** Rathnavel
**Targets:** iglp-workspace (Next.js 16, Supabase, Tailwind v4)

## 1. Goals

When a teammate accepts an invite, walk them through a polished, mandatory onboarding wizard that collects:

- Personal & contact details
- Emergency contact
- KYC documents (Aadhaar + PAN — required) and education docs (10th, 12th, degree — optional)
- Bank details for payroll
- e-acceptance of company policy

Plus:

- Beautiful Linear/Vercel-style **invite email template** that replaces the default Supabase magic-link mail.
- Stable **employee codes** (`IGLP-0001…`) so name collisions never break dropdowns, payroll, or future integrations.
- **Auto-verify-on-submit** with an admin-reject path for compliance trail (full verification queue is Phase 2).

## 2. Non-goals (MVP)

- No external KYC vendor (Hyperverge / IDfy / Karza) — manual review only.
- No payslip generation. No real payroll run. We just collect bank details so it's ready when payroll lands.
- No e-signature provider integration. The "policy acceptance" is a checkbox + timestamp, not a DSC.
- No biometric Aadhaar verification, no DigiLocker pull. Image upload + masked storage only.

## 3. Architecture

### 3.1 Schema additions (`supabase/migrations/<ts>_hr_onboarding.sql`)

```sql
-- Employee code: human-readable canonical id, unique, immutable.
alter table profiles
  add column employee_code text unique,
  add column dob date,
  add column phone text,
  add column gender text check (gender in ('male','female','other','prefer_not_say')),
  add column address text,                 -- single text block, multiline ok for MVP
  add column emergency_contact_name text,
  add column emergency_contact_relation text,
  add column emergency_contact_phone text,
  -- KYC
  add column aadhaar_last4 char(4),         -- store last 4 only; full image goes to storage
  add column pan text,                      -- uppercased, 10 chars; format checked
  add column kyc_status text not null default 'pending'
    check (kyc_status in ('pending','submitted','verified','rejected')),
  add column kyc_rejected_reason text,
  add column kyc_submitted_at timestamptz,
  add column kyc_verified_at timestamptz,
  -- Education flags
  add column has_college_degree boolean not null default false,
  add column degree_university text,
  add column degree_year int,
  -- Bank
  add column bank_account_holder text,
  add column bank_account_number text,
  add column bank_ifsc text,
  add column bank_name text,
  -- Onboarding state
  add column onboarding_complete boolean not null default false,
  add column onboarding_completed_at timestamptz,
  add column policy_accepted_at timestamptz;

create unique index on profiles (lower(pan)) where pan is not null;

-- Employee code generator: zero-padded sequence, prefixed.
create sequence if not exists employee_code_seq start 1 increment 1;

create or replace function next_employee_code() returns text
  language sql stable as $$
    select 'IGLP-' || lpad(nextval('employee_code_seq')::text, 4, '0');
  $$;

-- Backfill existing profiles, then enforce.
update profiles set employee_code = next_employee_code()
 where employee_code is null;
alter table profiles alter column employee_code set not null;

-- Trigger to auto-assign code on insert.
create or replace function set_employee_code() returns trigger
language plpgsql as $$
begin
  if new.employee_code is null then
    new.employee_code := next_employee_code();
  end if;
  return new;
end;
$$;
create trigger profiles_set_employee_code
  before insert on profiles
  for each row execute function set_employee_code();

-- Document store
create table employee_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in (
    'aadhaar_front','aadhaar_back','pan','marksheet_10','marksheet_12','degree'
  )),
  storage_path text not null,           -- key in 'employee-docs' bucket
  original_filename text,
  mime text,
  size_bytes int,
  uploaded_at timestamptz not null default now(),
  unique (user_id, kind)                -- one of each per user; replace = update path
);

-- RLS
alter table employee_documents enable row level security;
create policy emp_docs_self_read on employee_documents
  for select using (user_id = auth.uid() or is_admin());
create policy emp_docs_self_write on employee_documents
  for insert with check (user_id = auth.uid());
create policy emp_docs_self_update on employee_documents
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Admin can delete (e.g., after rejection cleanup)
create policy emp_docs_admin_delete on employee_documents
  for delete using (is_admin());
```

### 3.2 Storage

Private bucket `employee-docs`. Object key: `<user_id>/<kind>-<uuid>-<filename>`.
Read via signed URLs (5-minute TTL) — only the owner or `is_admin()`.

## 4. Onboarding wizard

### 4.1 Routing

- `/onboarding` — protected route. `requireUser()` then check `profile.onboarding_complete`. If true, redirect to `/app`. If false, render the wizard.
- All `/app/*` and `/admin/*` routes get a server-side guard that **redirects to `/onboarding` when `onboarding_complete = false`** (admin role bypass — admins go straight to `/admin`).

### 4.2 Steps (5 total, visible progress strip at top)

1. **Personal** — full name confirm, DOB, gender, phone, address. Required to advance.
2. **Emergency contact** — name, relation, phone. Required.
3. **KYC** — Aadhaar front + back upload, last-4 digits input, PAN upload + PAN number. Format-validated client side and server side. Required.
4. **Education** — 10th marksheet, 12th marksheet, "Do you have a college degree?" toggle → if yes, degree upload + university + year. Optional except the toggle.
5. **Bank & policy** — bank account holder, account number, IFSC, bank name. Then a checkbox "I accept the IGLP company policy" + a "Submit" button. On submit:
   - `kyc_status = 'submitted'` then immediately `'verified'` (per "auto-verify-on-submit" choice)
   - `onboarding_complete = true`
   - `onboarding_completed_at = now()`
   - `policy_accepted_at = now()`
   - Redirect to `/app`.

### 4.3 Validation

- Aadhaar last 4: regex `^\d{4}$`
- PAN: regex `^[A-Z]{5}[0-9]{4}[A-Z]$` (server-side normalization to uppercase)
- IFSC: regex `^[A-Z]{4}0[A-Z0-9]{6}$`
- Phone: `^\+?\d{10,15}$`
- File size cap: 5 MB per document; allowed mime: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`
- DOB: must be ≥ 18 years ago

### 4.4 Server actions (`src/lib/onboarding/actions.ts`)

```ts
saveOnboardingStep(step: 1|2|3|4|5, formData: FormData): Promise<State>
signEmployeeDocUploadUrl(kind: DocKind, filename: string, contentType: string)
markOnboardingComplete(): Promise<State>
```

### 4.5 UI components

```
src/app/onboarding/
  layout.tsx        # bare layout, no app chrome, no chat dock
  page.tsx          # wizard shell (server component) — loads current step state
  steps/
    personal.tsx
    emergency.tsx
    kyc.tsx
    education.tsx
    bank-policy.tsx
  document-upload.tsx   # reusable file dropzone, signed-PUT, preview
  progress-strip.tsx
```

Wizard state lives in `profiles` (each step writes its fields). No separate `onboarding_state` table — schema is the source of truth, simpler.

## 5. Admin "reject KYC" path (Phase 1, lightweight)

- `/admin/team/[id]` page (existing or new) gets a **KYC panel**: shows uploaded docs, Aadhaar last 4, PAN, bank details, with two buttons: **Reject (with reason)** and **Reset onboarding**.
- Reject sets `kyc_status='rejected'`, `kyc_rejected_reason`, `onboarding_complete=false`. Employee is sent back to step 3 on next login with a banner showing the reason.
- The full "verification queue" view across all employees is Phase 2.

## 6. Beautiful invite email

### 6.1 Template choice
Linear/Vercel tone — clean white, emerald accent, serif H1, single CTA.

### 6.2 Implementation

- Use `@react-email/components` (already in deps) to author the template at `src/emails/invite.tsx`.
- Render to HTML at send time and use it as the **body of Supabase Auth's "Invite User" email template**, OR send via Resend ourselves on top of Supabase invite issuance.

**Recommended:** **send the invite email ourselves through Resend**, not through Supabase Auth's mailer. Reasons:
- Supabase Auth's invite mailer uses a fixed `{{ .ConfirmationURL }}` — limited HTML control, sandbox limits, less predictable from Hostinger SMTP.
- Resend already wired with verified Hostinger domain (per stack decisions). Pixel-perfect React Email templates render reliably.
- Flow: admin clicks "Invite" → server action calls `supabase.auth.admin.generateLink({ type: 'invite', email })` to get a tokenized link → we email it via Resend with the React Email template → recipient clicks link → existing `/auth/callback` flow handles it.

**Template content:**
- IGLP wordmark in serif at top
- H1: "Welcome to International Garudas, {first_name}."
- Subtext: 1-2 lines of personal note (admin can edit before sending)
- Big emerald CTA: "Set up your account →"
- Below CTA: a 3-bullet "what to expect" list (you'll set a password, complete KYC, then you're in)
- Plain-text fallback included via React Email's text variant

### 6.3 Files

```
src/emails/
  invite.tsx               # React Email template
  layout.tsx               # shared header/footer
src/lib/team/invite.ts     # MODIFY — switch from supabase.auth.admin.inviteUserByEmail to:
                           #   1. generateLink({ type: 'invite' })
                           #   2. resend.emails.send with React Email render
```

The `inviteUserByEmail` call is replaced; everything else in the invite UI stays the same.

## 7. Name-collision strategy

- `employee_code` becomes the **canonical identifier** in all human-facing pickers, payroll docs, ID cards, and exports.
- Backfill existing profiles with codes via the migration above. Future inserts get one via trigger.
- Update teammate pickers (chat, tasks, expenses, research, file library) to render: `{full_name} · {employee_code}` so even on identical names there's never ambiguity.
- The backend continues to use the UUID `profiles.id` as the FK everywhere — `employee_code` is for humans, not joins.

## 8. RLS & security spine

- `profiles`: existing policies extended — owner can SELECT/UPDATE most fields; admin can SELECT/UPDATE all. Sensitive fields (`bank_account_number`, `aadhaar_last4`, `pan`) are NOT exposed to other employees via the existing `profiles_read_active` policy — split into a view `public.team_directory` that omits them, and update teammate picker queries to use that view.
- `employee_documents`: see policies in §3.1.
- Storage `employee-docs`: only owner + admin can read; only owner can write.

## 9. Edge cases

- **Re-invite scenario:** if invite is reissued for an existing profile that hasn't completed onboarding, employee_code is preserved. Step state remains.
- **Admin onboarding:** admins skip the wizard. The post-login redirect for admins goes straight to `/admin`. Their `onboarding_complete` is set to `true` on creation via the seed script.
- **PAN unique conflict:** if two employees somehow submit the same PAN, the unique index throws. Server action surfaces "This PAN is already registered" error toast.
- **Network drop mid-wizard:** wizard saves on each step's "Continue" click. Returning to `/onboarding` resumes at the first incomplete step.
- **No college degree:** toggle hides the upload, leaves `degree_university` and `degree_year` null. Validation skips them.

## 10. Phasing

- **Phase 1 (this spec):** schema + employee_code + wizard (5 steps) + auto-verify-on-submit + Resend-based invite email + name-collision pickers update
- **Phase 2:** admin verification queue (`/admin/kyc`) + reject reasons UI polish + audit log of doc views
- **Phase 3:** integrate a real KYC vendor (Hyperverge or IDfy) for Aadhaar + PAN authenticity check
- **Phase 4:** payroll module on top of bank details

Total Phase 1: ~6-8 hours focused work (overlaps with chat dock work; can ship sequentially after the chat agent finishes).

## 11. Risks

- **Aadhaar legal posture:** storing even masked Aadhaar without UIDAI consent docs is a grey zone for non-banking entities. Treat the masked storage as a stopgap — Phase 3 vendor integration is the right long-term answer. Have a clear consent line on the wizard page: "I consent to IGLP storing this for HR records under Indian law."
- **PAN duplicate detection:** unique index will cause a confusing error if two employees mis-key. Surface a clear message.
- **Document storage costs:** 6 docs × 10 employees × 5 MB ≈ 300 MB. Trivial on Supabase free tier; budget for growth.
- **Backfilling employee_code on a populated DB:** the migration backfills before adding NOT NULL. Must run in a transaction (Supabase migrations already do).
