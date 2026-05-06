-- ============================================================
-- IGLP Workspace — Phase 5: File uploads (Storage + metadata table)
-- Run in Supabase SQL Editor.
-- ============================================================

-- Storage buckets (idempotent)
insert into storage.buckets (id, name, public) values ('task-files', 'task-files', false)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('research-docs', 'research-docs', false)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
  on conflict (id) do nothing;

-- Metadata table (tracks uploads independent of storage API)
create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  bucket text not null check (bucket in ('task-files', 'research-docs', 'avatars')),
  storage_path text not null,
  filename text not null,
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  department public.department,
  task_id uuid references public.tasks(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (bucket, storage_path)
);

create index if not exists files_uploader_idx on public.files (uploaded_by);
create index if not exists files_task_idx on public.files (task_id);
create index if not exists files_dept_idx on public.files (department);

-- RLS on metadata
alter table public.files enable row level security;

-- Uploader can always read own
drop policy if exists "files_read_own" on public.files;
create policy "files_read_own" on public.files for select using (auth.uid() = uploaded_by);

-- Admin reads all
drop policy if exists "files_read_admin" on public.files;
create policy "files_read_admin" on public.files for select using (public.is_admin());

-- Same-department can read research-docs
drop policy if exists "files_read_dept_research" on public.files;
create policy "files_read_dept_research" on public.files for select
  using (
    bucket = 'research-docs'
    and department is not null
    and department = (select department from public.profiles where id = auth.uid())
  );

-- Task assignee can read files on their task
drop policy if exists "files_read_task_assignee" on public.files;
create policy "files_read_task_assignee" on public.files for select
  using (
    bucket = 'task-files'
    and task_id is not null
    and exists (
      select 1 from public.tasks t
      where t.id = files.task_id and t.assigned_to = auth.uid()
    )
  );

-- Anyone can insert metadata for their own upload
drop policy if exists "files_insert_own" on public.files;
create policy "files_insert_own" on public.files for insert
  with check (auth.uid() = uploaded_by);

-- Uploader or admin can delete
drop policy if exists "files_delete_own" on public.files;
create policy "files_delete_own" on public.files for delete using (auth.uid() = uploaded_by);
drop policy if exists "files_delete_admin" on public.files;
create policy "files_delete_admin" on public.files for delete using (public.is_admin());

grant select, insert, delete on public.files to authenticated;

-- ------------------------------------------------------------
-- Storage.objects RLS
-- Each authenticated user can write under their own `{uid}/...` prefix.
-- Reads mirror files table logic via file_granted_read() helper.
-- ------------------------------------------------------------

-- Allow authenticated users to upload into the three buckets under their uid prefix
drop policy if exists "storage_insert_own_prefix" on storage.objects;
create policy "storage_insert_own_prefix" on storage.objects for insert to authenticated
  with check (
    bucket_id in ('task-files', 'research-docs', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can read their own uploads
drop policy if exists "storage_select_own" on storage.objects;
create policy "storage_select_own" on storage.objects for select to authenticated
  using (
    bucket_id in ('task-files', 'research-docs', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admins read everything in the three buckets
drop policy if exists "storage_select_admin" on storage.objects;
create policy "storage_select_admin" on storage.objects for select to authenticated
  using (
    bucket_id in ('task-files', 'research-docs', 'avatars')
    and public.is_admin()
  );

-- Same-department research-docs read
drop policy if exists "storage_select_research_dept" on storage.objects;
create policy "storage_select_research_dept" on storage.objects for select to authenticated
  using (
    bucket_id = 'research-docs'
    and exists (
      select 1
        from public.files f
        join public.profiles me on me.id = auth.uid()
       where f.bucket = 'research-docs'
         and f.storage_path = storage.objects.name
         and f.department = me.department
    )
  );

-- Public read for avatars bucket (objects) — mirrors bucket public flag
drop policy if exists "storage_select_avatars_public" on storage.objects;
create policy "storage_select_avatars_public" on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');

-- Delete own objects
drop policy if exists "storage_delete_own" on storage.objects;
create policy "storage_delete_own" on storage.objects for delete to authenticated
  using (
    bucket_id in ('task-files', 'research-docs', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admin delete any
drop policy if exists "storage_delete_admin" on storage.objects;
create policy "storage_delete_admin" on storage.objects for delete to authenticated
  using (
    bucket_id in ('task-files', 'research-docs', 'avatars')
    and public.is_admin()
  );
