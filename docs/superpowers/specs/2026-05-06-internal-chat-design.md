# Internal Chat — Design Spec

**Date:** 2026-05-06
**Status:** Approved for implementation
**Owner:** Rathnavel
**Targets:** iglp-workspace (Next.js 15, Supabase, Tailwind v4)

## 1. Goals

A Messenger-style chat for the IGLP team:

- Realtime 1:1 DMs and group chats between any active employees and admins
- Text, emoji, image and file attachments
- Typing indicators and read receipts (per-conversation `last_read_at`)
- Admins can silently audit every conversation across the org with full-text search
- No new dependencies — uses Supabase Postgres + Realtime + Storage already in the stack

## 2. Non-goals (MVP)

- No voice/video. No reactions. No threads/replies. No message pinning.
- No external email digest of unread chats.
- No multi-attachment-per-message — one optional attachment per message; that's enough.
- No federation — internal only, requires `is_active = true`.

## 3. Architecture

### 3.1 Tables (`supabase/migrations/<ts>_chat.sql`)

```
conversations
  id              uuid pk default gen_random_uuid()
  kind            text not null check (kind in ('dm','group'))
  title           text                       -- group only
  created_by      uuid references profiles(id) on delete set null
  created_at      timestamptz default now()
  last_message_at timestamptz default now()  -- updated by trigger; powers list ordering

conversation_members
  conversation_id uuid references conversations(id) on delete cascade
  user_id         uuid references profiles(id) on delete cascade
  joined_at       timestamptz default now()
  last_read_at    timestamptz default 'epoch'
  primary key (conversation_id, user_id)

messages
  id              uuid pk default gen_random_uuid()
  conversation_id uuid references conversations(id) on delete cascade
  sender_id       uuid references profiles(id) on delete set null
  body            text not null default ''   -- markdown allowed
  kind            text not null default 'text' check (kind in ('text','image','file'))
  attachment_path text                       -- storage object key when kind != 'text'
  attachment_name text                       -- original filename for display
  attachment_size int                        -- bytes
  created_at      timestamptz default now()
  edited_at       timestamptz
  deleted_at      timestamptz                -- soft delete; row stays for admin audit
  body_tsv        tsvector generated always as (to_tsvector('english', coalesce(body,''))) stored

create index on messages (conversation_id, created_at desc);
create index on messages using gin (body_tsv);
create index on conversations (last_message_at desc);
```

Trigger: after insert on `messages` → update `conversations.last_message_at = now()`.

### 3.2 Storage

Private bucket `chat-attachments`. Object key: `<conversation_id>/<message_id>-<filename>`. Reads via signed URLs (60s TTL); writes via a server action that issues a signed upload URL.

### 3.3 RLS — the security spine

Helper already exists: `is_admin()` (returns true when caller's profile.role = 'admin').

`conversations`
- SELECT: `exists (select 1 from conversation_members m where m.conversation_id = id and m.user_id = auth.uid()) or is_admin()`
- INSERT: any authenticated user (creator becomes a member)
- UPDATE: only the creator OR an admin (rename group, etc.)
- DELETE: admin only

`conversation_members`
- SELECT: members of the same conversation OR admin
- INSERT: only by the conversation creator (during group creation) or by `is_admin()`. (DMs add both members at creation in a transaction.)
- DELETE: a user can remove themselves; admin can remove anyone

`messages`
- SELECT: member of the conversation OR `is_admin()`
- INSERT: must be a member of the conversation (admins explicitly **cannot** insert into conversations they aren't a member of — preserves silent oversight)
- UPDATE: `sender_id = auth.uid()` (only edits to body/edited_at allowed; cannot change conversation_id, sender_id, deleted_at via RLS — enforce in trigger)
- DELETE: never via API; soft-delete by setting `deleted_at` through an RPC that also requires `sender_id = auth.uid()`

### 3.4 Realtime

- One Postgres Realtime subscription per opened conversation:
  `channel('messages').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'conversation_id=eq.<id>' }, ...)`
- Typing indicators via Realtime **broadcast** on a separate channel `typing:<conversation_id>`. Client publishes `{ user_id, ts }` every 1s while typing; UI shows "X is typing…" if a value within last 3s exists.
- Presence: optional v2; defer.

### 3.5 Admin "silent" guarantees

- Admin viewing a conversation **never** writes to `last_read_at` (the audit page uses a server action that skips the bump).
- Admin **never** appears as a `conversation_member` unless explicitly added.
- Admin oversight uses ordinary SELECT through RLS (`is_admin()` branch), so no separate service-role queries leak.
- Admin cannot send into a conversation they aren't in (RLS INSERT check).

## 4. Routing & UI

### 4.1 Employee — `/app/chat`

Two-column layout:
- **Left rail (server-rendered):** conversation list ordered by `last_message_at desc`. Each row shows other participant(s), last message preview, unread badge (computed from `last_read_at`).
- **Right pane:** if a conversation is selected (`/app/chat/[id]`), render thread + composer; otherwise an empty state with a "New chat" button.

Client islands:
- `MessageStream` — subscribes to Realtime, appends new messages, auto-scrolls.
- `Composer` — textarea (Cmd+Enter to send), paste/drop to upload, typing-broadcast on input.
- `NewChatDialog` — search teammates, multi-select to start a group, single-select for DM.

### 4.2 Admin — `/admin/chat`

- **Left rail:** every conversation in the org, with search box (full-text across all messages, returns conversations with snippet preview).
- **Right pane:** read-only thread view. No composer. No typing broadcast. No `last_read_at` write.

### 4.3 Component map

```
src/app/app/chat/
  page.tsx                  # /app/chat — list + empty state
  [id]/page.tsx             # selected conversation (server-rendered initial messages)
  conversation-list.tsx     # client island for unread badges + selection
  message-stream.tsx        # client realtime subscriber
  composer.tsx              # client; send + upload + typing
  new-chat-dialog.tsx       # client; teammate search

src/app/admin/chat/
  page.tsx                  # /admin/chat — audit list + search
  [id]/page.tsx             # read-only thread

src/lib/chat/
  actions.ts                # createDm, createGroup, sendMessage, editMessage, deleteMessage,
                            # markRead, signUploadUrl, searchAllMessages (admin)
  types.ts                  # Conversation, Message, Member
  realtime.ts               # client helper to subscribe + unsubscribe
```

## 5. Server actions (signatures)

```ts
// src/lib/chat/actions.ts
"use server";

createDm(otherUserId: string): Promise<{ conversationId: string }>
  // idempotent: if a DM exists between (auth.uid, otherUserId) return it; otherwise create
  //   1) insert conversations (kind='dm')
  //   2) insert two conversation_members rows in same transaction (rpc or supabase.rpc('create_dm', ...))

createGroup(memberIds: string[], title: string): Promise<{ conversationId: string }>

sendMessage(conversationId: string, body: string, attachment?: { path, name, size, kind }): Promise<{ messageId: string }>

editMessage(messageId: string, body: string): Promise<void>
  // sets edited_at = now()

deleteMessage(messageId: string): Promise<void>
  // sets deleted_at = now() — sender only

markRead(conversationId: string): Promise<void>
  // sets conversation_members.last_read_at = now() — skipped if caller is admin and not a member

signUploadUrl(conversationId: string, filename: string, contentType: string): Promise<{ url, path }>
  // verifies caller is a member; mints signed PUT to chat-attachments

searchAllMessages(query: string): Promise<Array<{ conversation_id, message_id, snippet, sender, created_at }>>
  // admin only — websearch_to_tsquery against messages.body_tsv
```

## 6. Edge cases & decisions

- **DM idempotency:** unique constraint isn't directly possible on a 2-row pair, so `create_dm` does it via PL/pgSQL: lock, look up, return existing if found.
- **Soft-delete display:** deleted messages render as `*[deleted]*` for participants and admins. Body is preserved in DB so admin audit isn't lossy.
- **Edits:** show "(edited)" next to timestamp. No edit history kept (YAGNI).
- **File size cap:** 10 MB per attachment, enforced server-side in `signUploadUrl`.
- **Group rename:** creator or admin only.
- **Member leaves group:** their membership row is deleted; their past messages stay (sender_id retained, profile cascade is `set null` so name renders as "Former teammate" only on profile delete, which we don't do).
- **No read receipts in groups:** in groups, "seen by N" is a stretch goal — MVP only shows unread for self.

## 7. Testing

- Manual: two-browser test (one employee, one admin in incognito).
  1. DM creation, send, receive in realtime
  2. Group creation, multi-member send/receive
  3. Image upload, file upload, signed URL render
  4. Admin sees both conversations in `/admin/chat` without joining
  5. Admin search returns hits with correct snippets
  6. Edit and delete behave correctly
  7. Unread badge clears on `/app/chat/[id]` open

- Unit: `createDm` idempotency, `markRead` skip-for-admin guard, `signUploadUrl` membership check.

## 8. Phasing

- **Phase 1 (this spec):** schema + RLS + 1:1 DM + text messages + Realtime
- **Phase 2:** group chats + member management
- **Phase 3:** attachments (image + file) + typing indicators
- **Phase 4:** admin oversight page (list + read + FTS search)
- **Phase 5:** read receipts + unread badges polish

Total: ~8 hours of focused work.

## 9. Open risks

- **Storage signed-URL TTL** — 60s for read may be too short if a user keeps a thread open; bump to 5 min if we see broken images.
- **Realtime fan-out cost** — Supabase free tier allows ~200 concurrent connections; 10-employee org is fine.
- **FTS language** — `'english'` config; OK for IGLP since chats are English. If multi-lingual later, switch to `'simple'`.
