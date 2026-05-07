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
 *
 * Membership is verified with a direct conversation_members query rather than
 * inferring it from the profiles join (which can return null due to RLS gaps,
 * causing false-negative "not a member" results).
 */
export async function loadConversationSnapshot(
  conversationId: string,
): Promise<{
  conversation: Conversation | null;
  members: ChatProfile[];
  messages: MessageWithSender[];
  isMember: boolean;
  error?: string;
}> {
  const me = await requireUser();
  const parsed = z.string().uuid().safeParse(conversationId);
  if (!parsed.success) {
    return {
      conversation: null,
      members: [],
      messages: [],
      isMember: false,
      error: "Invalid conversation id",
    };
  }
  const supabase = await createSupabaseServerClient();

  // Run the conversation load and the direct membership check in parallel.
  const [{ conversation, members }, { data: myMembership, error: memberErr }] =
    await Promise.all([
      loadConversation(supabase, parsed.data),
      supabase
        .from("conversation_members")
        .select("user_id")
        .eq("conversation_id", parsed.data)
        .eq("user_id", me.id)
        .maybeSingle(),
    ]);

  if (memberErr) {
    console.error("[chat] membership check error:", memberErr);
  }

  if (!conversation) {
    return {
      conversation: null,
      members: [],
      messages: [],
      isMember: false,
      error: "Conversation not found",
    };
  }

  // Use the direct DB check — reliable regardless of profile join RLS state.
  const isMember = !!myMembership;
  if (!isMember) {
    return {
      conversation: null,
      members: [],
      messages: [],
      isMember: false,
      error: "Not a member of this conversation",
    };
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
