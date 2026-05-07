// Server-side helpers for loading chat data (composed from RLS-safe selects).
import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ChatProfile,
  Conversation,
  ConversationListItem,
  Message,
  MessageWithSender,
} from "./types";

type SupabaseClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/** Load conversations the caller can see (member or admin). For admin, pass adminAll=true. */
export async function loadConversationsForUser(
  supabase: SupabaseClient,
  userId: string,
): Promise<ConversationListItem[]> {
  // 1) Find the conversations the user belongs to (and the user's own last_read_at).
  const { data: myMemberships } = await supabase
    .from("conversation_members")
    .select("conversation_id, last_read_at")
    .eq("user_id", userId);

  const ids = (myMemberships ?? []).map((m) => m.conversation_id as string);
  if (ids.length === 0) return [];
  const lastReadByConvo = new Map<string, string>(
    (myMemberships ?? []).map((m) => [
      m.conversation_id as string,
      m.last_read_at as string,
    ]),
  );

  return enrichConversations(supabase, ids, lastReadByConvo);
}

/** Admin oversight: every conversation in the org. last_read map empty (admin = silent). */
export async function loadConversationsForAdmin(
  supabase: SupabaseClient,
): Promise<ConversationListItem[]> {
  const { data } = await supabase
    .from("conversations")
    .select("id")
    .order("last_message_at", { ascending: false })
    .limit(200);
  const ids = (data ?? []).map((r) => r.id as string);
  if (ids.length === 0) return [];
  return enrichConversations(supabase, ids, new Map());
}

async function enrichConversations(
  supabase: SupabaseClient,
  ids: string[],
  lastReadByConvo: Map<string, string>,
): Promise<ConversationListItem[]> {
  const [convosRes, membersRes] = await Promise.all([
    supabase
      .from("conversations")
      .select("id, kind, title, created_by, created_at, last_message_at")
      .in("id", ids)
      .order("last_message_at", { ascending: false }),
    supabase
      .from("conversation_members")
      .select(
        "conversation_id, user_id, profile:profiles!conversation_members_user_id_fkey(id, full_name, email, avatar_url, department, role)",
      )
      .in("conversation_id", ids),
  ]);

  const convos = (convosRes.data ?? []) as Conversation[];

  type MemberRow = {
    conversation_id: string;
    user_id: string;
    profile: ChatProfile | null;
  };
  const memberRows = (membersRes.data ?? []) as unknown as MemberRow[];
  const membersByConvo = new Map<string, ChatProfile[]>();
  for (const m of memberRows) {
    if (!m.profile) continue;
    const list = membersByConvo.get(m.conversation_id) ?? [];
    list.push(m.profile);
    membersByConvo.set(m.conversation_id, list);
  }

  // Latest message per conversation. Avoid heavy aggregates: pull the most recent
  // 1 row per id with a small loop. RLS already constrains visibility.
  type LastMessage = Pick<
    Message,
    "id" | "body" | "kind" | "created_at" | "sender_id" | "deleted_at"
  >;
  const lastMessages = new Map<string, LastMessage>();
  await Promise.all(
    ids.map(async (id) => {
      const { data } = await supabase
        .from("messages")
        .select("id, body, kind, created_at, sender_id, deleted_at")
        .eq("conversation_id", id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data) lastMessages.set(id, data as unknown as LastMessage);
    }),
  );

  return convos.map((c) => {
    const lastReadAt = lastReadByConvo.get(c.id) ?? "1970-01-01T00:00:00.000Z";
    const last = lastMessages.get(c.id) ?? null;
    const unread =
      !!last &&
      last.sender_id !== null &&
      lastReadByConvo.size > 0 &&
      new Date(last.created_at).getTime() > new Date(lastReadAt).getTime();
    return {
      conversation: c,
      members: membersByConvo.get(c.id) ?? [],
      last_message: last,
      unread,
      last_read_at: lastReadAt,
    };
  });
}

export async function loadConversation(
  supabase: SupabaseClient,
  conversationId: string,
): Promise<{
  conversation: Conversation | null;
  members: ChatProfile[];
}> {
  const [convoRes, membersRes] = await Promise.all([
    supabase
      .from("conversations")
      .select("id, kind, title, created_by, created_at, last_message_at")
      .eq("id", conversationId)
      .maybeSingle(),
    supabase
      .from("conversation_members")
      .select(
        "user_id, profile:profiles!conversation_members_user_id_fkey(id, full_name, email, avatar_url, department, role)",
      )
      .eq("conversation_id", conversationId),
  ]);

  if (convoRes.error) {
    console.error(
      "[chat] loadConversation — conversations error:",
      convoRes.error,
    );
  }
  if (membersRes.error) {
    console.error("[chat] loadConversation — members error:", membersRes.error);
  }

  const conversation = (convoRes.data ?? null) as Conversation | null;
  type Row = { user_id: string; profile: ChatProfile | null };
  const members = ((membersRes.data ?? []) as unknown as Row[])
    .map((r) => r.profile)
    .filter((p): p is ChatProfile => p !== null);

  return { conversation, members };
}

export async function loadMessages(
  supabase: SupabaseClient,
  conversationId: string,
  limit = 100,
): Promise<MessageWithSender[]> {
  const { data } = await supabase
    .from("messages")
    .select(
      "id, conversation_id, sender_id, body, kind, attachment_path, attachment_name, attachment_size, created_at, edited_at, deleted_at, sender:profiles!messages_sender_id_fkey(id, full_name, email, avatar_url, department, role)",
    )
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(limit);

  type Row = Message & { sender: ChatProfile | null };
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    ...r,
    sender: r.sender,
  }));
}

export function conversationDisplayTitle(
  item: { conversation: Conversation; members: ChatProfile[] },
  viewerId: string | null,
): string {
  if (item.conversation.title) return item.conversation.title;
  if (item.conversation.kind === "dm") {
    const other = item.members.find((m) => m.id !== viewerId);
    return other?.full_name ?? other?.email ?? "Direct message";
  }
  // group fallback
  const names = item.members
    .filter((m) => m.id !== viewerId)
    .slice(0, 3)
    .map((m) => m.full_name ?? m.email.split("@")[0]);
  return names.length > 0 ? names.join(", ") : "Group";
}
