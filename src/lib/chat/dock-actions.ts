"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";
import {
  loadConversation,
  loadConversationsForUser,
  loadMessages,
} from "./queries";
import type {
  ChatProfile,
  ConversationListItem,
  Conversation,
  MessageWithSender,
} from "./types";

/**
 * Loads everything a single dock window needs for one conversation.
 * RLS still applies — non-members get an empty snapshot, never another user's data.
 */
export async function loadConversationSnapshot(
  conversationId: string
): Promise<{
  conversation: Conversation | null;
  members: ChatProfile[];
  messages: MessageWithSender[];
  isMember: boolean;
}> {
  const me = await requireUser();
  const parsed = z.string().uuid().safeParse(conversationId);
  if (!parsed.success) {
    return { conversation: null, members: [], messages: [], isMember: false };
  }
  const supabase = await createSupabaseServerClient();

  const { conversation, members } = await loadConversation(supabase, parsed.data);
  if (!conversation) {
    return { conversation: null, members: [], messages: [], isMember: false };
  }
  const isMember = members.some((m) => m.id === me.id);
  if (!isMember) {
    return { conversation: null, members: [], messages: [], isMember: false };
  }

  const messages = await loadMessages(supabase, parsed.data);
  return { conversation, members, messages, isMember: true };
}

/** Returns the viewer's conversation list for the dock picker. */
export async function loadDockConversations(): Promise<ConversationListItem[]> {
  const me = await requireUser();
  const supabase = await createSupabaseServerClient();
  return loadConversationsForUser(supabase, me.id);
}

/** Returns the active teammate roster (excluding self) for NewChatDialog. */
export async function loadDockTeammates(): Promise<ChatProfile[]> {
  const me = await requireUser();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, email, avatar_url, department, role")
    .eq("is_active", true)
    .neq("id", me.id)
    .order("full_name", { ascending: true, nullsFirst: false })
    .order("email", { ascending: true });
  return (data ?? []) as ChatProfile[];
}
