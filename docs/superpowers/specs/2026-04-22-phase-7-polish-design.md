# Phase 7 — Polish & Power Features

Date: 2026-04-22
Status: Approved — proceeding to implementation

## Scope

Five bundled features, one phase, one merge:

1. Dynamic Gemini image model selector
2. Deep research reports with on-page SEO analysis
3. Product upload fix + visible products gallery
4. Invite flow + admin-editable roles
5. In-app clickable/editable calendar

Out of scope: recurring events, reminders, iCal sync, external calendar sync, paid SERP APIs, product variants/inventory, role-based UI permission gating beyond admin vs employee.

---

## 1. Dynamic Gemini Image Model Selector

**Problem:** Media Studio currently exposes two hardcoded image models.

**Solution:**
- `GET /api/media/models` — server route that calls `ai.models.list()` via `@google/genai`, filters to image-capable models (names matching `imagen` or known image-capable Gemini variants like `gemini-2.5-flash-image-preview`, `gemini-2.0-flash-exp`), returns `{id, label, kind}` where `kind` is `'imagen' | 'gemini-image'`. Cached in-memory for 1 hour.
- Curated fallback list embedded in route: Imagen 3/4, Nano Banana (gemini-2.5-flash-image-preview), etc. Used if live fetch fails.
- `MediaStudio` and `BatchPanel` fetch this on mount, populate the dropdown.
- `/api/media/generate` and `/api/media/batch` dispatch by `kind`:
  - `imagen` → `ai.models.generateImages({model, prompt, numberOfImages})`
  - `gemini-image` → `ai.models.generateContent({model, contents: [prompt], config: {responseModalities: ['IMAGE']}})`

## 2. Deep Research Reports

**Problem:** Research currently returns raw search results. User wants a full branded report like FireCrawl's deep-research output — aggregated, with images, SEO observations, sources.

**Solution:**

New table (migration 0007):
```sql
create table research_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  query text not null,
  mode text not null check (mode in ('quick','deep','report')),
  report_markdown text not null,
  sources jsonb not null default '[]',
  images jsonb not null default '[]',
  created_at timestamptz not null default now()
);
-- RLS: owner can select/insert; admin can select all.
```

Routes:
- `POST /api/research/deep` — uses `firecrawl.deepResearch({query, maxDepth: 2, maxUrls: 8})`. Returns `{finalAnalysis, sources, activities}` and saves a `research_reports` row with `mode='deep'`.
- `POST /api/research/report` — pipeline:
  1. `firecrawl.search(query, {limit: 8, scrapeOptions: {formats: ['markdown','screenshot']}})`
  2. For each result scrape page HTML + metadata.
  3. Feed aggregated content to Gemini 2.5 Pro with a structured prompt asking for:
     - **Summary** (3-5 paragraphs)
     - **Key Facts** (bulleted)
     - **Sources** (per URL: title, domain, 2-sentence snippet)
     - **On-page SEO observations** (per URL: title, meta description, H1/H2/H3 outline, top keywords by density, word count, internal/external link counts)
     - **Images** (list of URLs from scraped pages)
  4. Save to `research_reports` with `mode='report'`.

UI:
- `/admin/research` + `/app/research` gain a mode toggle: `Quick` (existing search), `Deep` (FireCrawl deep-research), `Report` (full Gemini-synthesized report).
- `ResearchReport` component renders markdown with embedded screenshots, collapsible source cards, download-as-markdown button.
- Past reports listed in a sidebar (per-user for employees, all for admin).

## 3. Product Upload Fix + Gallery

**Problem:** Product uploads error out; no visible gallery.

**Investigation-first approach** — read `src/app/app/files/upload-form.tsx` and `src/lib/files/actions.ts` to diagnose before changing. Likely causes:
- Server-action body size limit (we raised to 25mb — verify still in place)
- Supabase storage bucket `products` not created / wrong RLS
- Missing MIME handling for image types
- Incorrect path template

Fix:
- Migration 0007 ensures `products` bucket exists with RLS policies: authenticated users insert their own files (`path` prefix = `{user_id}/`), all authenticated users can read, admins can delete.
- Admin view at `/admin/products`: grid gallery of all product images, filter by uploader (profile dropdown), delete action.
- Employee view at `/app/products`: grid of own uploads + upload form.
- If the existing `/app/files` and `/admin/files` flows already cover "products" conceptually, instead add a filtered "Products" tab rather than a second route set — decide after reading the files module.

## 4. Invite + Editable Roles

**Problem:** Admin wants to invite people with specific positions (social-media-analyst, intern, copy-analyst, media-analyst, …) and see who's been invited.

**Solution:**

Migration 0007:
```sql
create table roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);
alter table profiles add column role_id uuid references roles(id);
-- Seed: admin, social-media-analyst, intern, copy-analyst, media-analyst
```

Existing `profiles.role` (`'admin' | 'employee'`) stays as the permission gate. `role_id` is the display label.

Routes:
- `POST/GET/PATCH/DELETE /api/roles` — admin-only CRUD.

UI at `/admin/team` (rewritten):
- **Roles section (top):** `RolesTable` with add/rename/delete. Protected: admin role can't be deleted.
- **Team section (below):** `InvitedUsersTable` columns: email, display name, role (editable inline dropdown), status (pending/active), invited_at, last_seen.
- **Invite button:** opens modal with email + role dropdown. Calls the existing invite flow (`lib/team/invite.ts`) with `role_id` stored in invite metadata so the profile inherits role on first login.

## 5. In-App Calendar

**Problem:** No calendar. User wants clickable/editable month view to save meetings and plan internal work.

**Solution:**

Migration 0007:
```sql
create table events (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references profiles(id) on delete cascade,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text,
  attendee_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- RLS: creator or attendee can read; creator can update/delete; admin sees all.
create index on events (starts_at);
```

Component `CalendarView`:
- Pure React + `date-fns` + `motion`. No FullCalendar dep.
- Month / Week / Day view toggle.
- Click empty slot → open `EventModal` (create).
- Click event → open `EventModal` (edit/delete).
- Attendee picker multi-select from profiles.

Routes:
- `GET/POST /api/calendar/events` — list (by date range) / create.
- `PATCH/DELETE /api/calendar/events/[id]` — update / delete.

Pages:
- `/admin/calendar` (all events) and `/app/calendar` (own + attending).
- Added to `WorkspaceShell` nav with `Calendar` lucide icon.

---

## Migration 0007 Summary

One file `supabase/migrations/0007_phase7_polish.sql` with:
- `roles` table + seed
- `profiles.role_id` column
- `events` table + index + RLS
- `research_reports` table + RLS
- `products` storage bucket + policies (create if not exists)

## File Inventory

New:
- `src/lib/calendar/{types.ts,actions.ts}`
- `src/lib/roles/{types.ts,actions.ts}`
- `src/lib/research/report-types.ts`
- `src/lib/media/models.ts`
- `src/app/api/media/models/route.ts`
- `src/app/api/research/deep/route.ts`
- `src/app/api/research/report/route.ts`
- `src/app/api/calendar/events/route.ts`
- `src/app/api/calendar/events/[id]/route.ts`
- `src/app/api/roles/route.ts`
- `src/app/api/roles/[id]/route.ts`
- `src/app/admin/calendar/page.tsx`
- `src/app/app/calendar/page.tsx`
- `src/app/admin/products/page.tsx` (or products-tab in files)
- `src/app/app/products/page.tsx` (or products-tab in files)
- `src/components/calendar/{calendar-view.tsx,event-modal.tsx}`
- `src/components/research/research-report.tsx`
- `src/components/team/{roles-table.tsx,invited-users-table.tsx}`
- `src/components/media/model-selector.tsx`

Modified:
- `src/app/admin/team/page.tsx` + `invite-form.tsx` (role dropdown)
- `src/lib/team/invite.ts` (accept role_id)
- `src/app/app/media/{generate-panel,batch-panel,media-studio}.tsx` (use selector)
- `src/app/api/media/{generate,batch}/route.ts` (dispatch by kind)
- `src/app/admin/research/page.tsx`, `src/app/app/research/{page.tsx,research-tabs.tsx}` (mode toggle + report view)
- `src/app/app/files/{upload-form,file-row}.tsx`, `src/lib/files/actions.ts` (upload fix)
- `src/components/layout/workspace-shell.tsx` (Calendar nav item)

## Verification Gates

- `npx tsc --noEmit` clean
- `npm run build` clean
- Manual smoke (after user runs migration):
  - Invite user with role → appears in team table with role label
  - Create event on calendar → visible, editable, deletable
  - Switch image model → generate works for both Imagen and Gemini-image families
  - Research → Report mode → produces markdown with sources, SEO, images
  - Upload product image → visible in products gallery

## Handoff (manual steps for user)

1. Run `supabase/migrations/0007_phase7_polish.sql` in Supabase SQL Editor.
2. Confirm `products` storage bucket exists (migration creates if missing).
3. Restart dev server.
