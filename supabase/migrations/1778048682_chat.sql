-- ===============================================================
-- Internal chat — schema, RLS, storage, helpers
-- Spec: docs/superpowers/specs/2026-05-06-internal-chat-design.md
-- ===============================================================

-- ---------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------
create table if not exists public.conversations (
  id              uuid primary key default gen_random_uuid(),
  kind            text not null check (kind in ('dm','group')),
  title           text,
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create index if not exists conversations_last_message_idx
  on public.conversations (last_message_at desc);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  joined_at       timestamptz not null default now(),
  last_read_at    timestamptz not null default 'epoch',
  primary key (conversation_id, user_id)
);

create index if not exists conversation_members_user_idx
  on public.conversation_members (user_id);

create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id       uuid references public.profiles(id) on delete set null,
  body            text not null default '',
  kind            text not null default 'text' check (kind in ('text','image','file')),
  attachment_path text,
  attachment_name text,
  attachment_size int,
  created_at      timestamptz not null default now(),
  edited_at       timestamptz,
  deleted_at      timestamptz,
  body_tsv        tsvector generated always as (to_tsvector('english', coalesce(body,''))) stored
);

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at desc);
create index if not exists messages_body_tsv_idx
  on public.messages using gin (body_tsv);

-- ---------------------------------------------------------------
-- Trigger: bump conversations.last_message_at on new message
-- ---------------------------------------------------------------
create or replace function public.chat_bump_last_message()
returns trigger language plpgsql as $$
begin
  update public.conversations
    set last_message_at = new.created_at
   where id = new.conversation_id;
  return new;
end;$$;

drop trigger if exists chat_bump_last_message_trigger on public.messages;
create trigger chat_bump_last_message_trigger
  after insert on public.messages
  for each row execute function public.chat_bump_last_message();

-- ---------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------
alter table public.conversations         enable row level security;
alter table public.conversation_members  enable row level security;
alter table public.messages              enable row level security;

-- conversations -------------------------------------------------
drop policy if exists "conversations_select"        on public.conversations;
create policy "conversations_select"
  on public.conversations for select
  using (
    exists (
      select 1 from public.conversation_members m
       where m.conversation_id = conversations.id
         and m.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "conversations_insert" on public.conversations;
create policy "conversations_insert"
  on public.conversations for insert
  with check (auth.uid() = created_by);

drop policy if exists "conversations_update" on public.conversations;
create policy "conversations_update"
  on public.conversations for update
  using (auth.uid() = created_by or public.is_admin())
  with check (auth.uid() = created_by or public.is_admin());

drop policy if exists "conversations_delete" on public.conversations;
create policy "conversations_delete"
  on public.conversations for delete
  using (public.is_admin());

-- conversation_members -----------------------------------------
drop policy if exists "members_select" on public.conversation_members;
create policy "members_select"
  on public.conversation_members for select
  using (
    public.is_admin()
    or user_id = auth.uid()
    or exists (
      select 1 from public.conversation_members me
       where me.conversation_id = conversation_members.conversation_id
         and me.user_id = auth.uid()
    )
  );

-- Insert: caller is the conversation creator OR admin OR self-insert (creator adds self)
drop policy if exists "members_insert" on public.conversation_members;
create policy "members_insert"
  on public.conversation_members for insert
  with check (
    public.is_admin()
    or exists (
      select 1 from public.conversations c
       where c.id = conversation_members.conversation_id
         and c.created_by = auth.uid()
    )
  );

-- Update last_read_at: only the row's owner
drop policy if exists "members_update_self" on public.conversation_members;
create policy "members_update_self"
  on public.conversation_members for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Delete: self-leave, admin, or creator removes
drop policy if exists "members_delete" on public.conversation_members;
create policy "members_delete"
  on public.conversation_members for delete
  using (
    user_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.conversations c
       where c.id = conversation_members.conversation_id
         and c.created_by = auth.uid()
    )
  );

-- messages ------------------------------------------------------
drop policy if exists "messages_select" on public.messages;
create policy "messages_select"
  on public.messages for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.conversation_members m
       where m.conversation_id = messages.conversation_id
         and m.user_id = auth.uid()
    )
  );

-- Sender must be a member of the conversation. Admins explicitly cannot
-- post into conversations they aren't a member of (silent oversight).
drop policy if exists "messages_insert" on public.messages;
create policy "messages_insert"
  on public.messages for insert
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversation_members m
       where m.conversation_id = messages.conversation_id
         and m.user_id = auth.uid()
    )
  );

-- Update: sender only.
drop policy if exists "messages_update_sender" on public.messages;
create policy "messages_update_sender"
  on public.messages for update
  using (sender_id = auth.uid())
  with check (sender_id = auth.uid());

-- No client deletes; rows are soft-deleted via update.
drop policy if exists "messages_delete_admin" on public.messages;
create policy "messages_delete_admin"
  on public.messages for delete
  using (public.is_admin());

grant select, insert, update, delete on public.conversations         to authenticated;
grant select, insert, update, delete on public.conversation_members  to authenticated;
grant select, insert, update, delete on public.messages              to authenticated;

-- ---------------------------------------------------------------
-- create_dm(other_uuid) — idempotent DM creation
-- ---------------------------------------------------------------
create or replace function public.create_dm(other_uuid uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  cid uuid;
  pair_lock_a bigint;
  pair_lock_b bigint;
begin
  if me is null then
    raise exception 'Not authenticated';
  end if;
  if other_uuid is null then
    raise exception 'other_uuid required';
  end if;
  if other_uuid = me then
    raise exception 'Cannot DM yourself';
  end if;

  -- Validate target is an active profile.
  if not exists (
    select 1 from public.profiles
     where id = other_uuid and is_active = true
  ) then
    raise exception 'Target user not found or inactive';
  end if;

  -- Stable per-pair advisory lock (order-independent).
  pair_lock_a := least(hashtextextended(me::text, 0), hashtextextended(other_uuid::text, 0));
  pair_lock_b := greatest(hashtextextended(me::text, 0), hashtextextended(other_uuid::text, 0));
  perform pg_advisory_xact_lock(pair_lock_a, pair_lock_b);

  -- Look for existing 2-member DM between exactly this pair.
  select c.id into cid
    from public.conversations c
   where c.kind = 'dm'
     and exists (
       select 1 from public.conversation_members m1
        where m1.conversation_id = c.id and m1.user_id = me
     )
     and exists (
       select 1 from public.conversation_members m2
        where m2.conversation_id = c.id and m2.user_id = other_uuid
     )
     and (
       select count(*) from public.conversation_members mc
        where mc.conversation_id = c.id
     ) = 2
   limit 1;

  if cid is not null then
    return cid;
  end if;

  insert into public.conversations (kind, created_by)
       values ('dm', me)
    returning id into cid;

  insert into public.conversation_members (conversation_id, user_id)
       values (cid, me), (cid, other_uuid);

  return cid;
end;$$;

grant execute on function public.create_dm(uuid) to authenticated;

-- ---------------------------------------------------------------
-- Storage: chat-attachments (private)
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public)
  values ('chat-attachments', 'chat-attachments', false)
  on conflict (id) do nothing;

drop policy if exists "chat_attach_insert_member" on storage.objects;
create policy "chat_attach_insert_member"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-attachments'
    and exists (
      select 1 from public.conversation_members m
       where m.user_id = auth.uid()
         and m.conversation_id::text = (storage.foldername(name))[1]
    )
  );

drop policy if exists "chat_attach_select_member" on storage.objects;
create policy "chat_attach_select_member"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (
      public.is_admin()
      or exists (
        select 1 from public.conversation_members m
         where m.user_id = auth.uid()
           and m.conversation_id::text = (storage.foldername(name))[1]
      )
    )
  );

drop policy if exists "chat_attach_delete_member" on storage.objects;
create policy "chat_attach_delete_member"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (
      public.is_admin()
      or exists (
        select 1 from public.conversation_members m
         where m.user_id = auth.uid()
           and m.conversation_id::text = (storage.foldername(name))[1]
      )
    )
  );

-- Realtime publication: ensure messages stream over postgres_changes.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.messages;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.conversations;
    exception when duplicate_object then null;
    end;
  end if;
end$$;
