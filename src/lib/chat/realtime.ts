"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { Message } from "./types";

/** Subscribe to INSERT events on messages for a single conversation. */
export function subscribeToMessages(
  conversationId: string,
  onInsert: (m: Message) => void
): RealtimeChannel {
  const supabase = createSupabaseBrowserClient();
  const channel = supabase
    .channel(`messages:${conversationId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        onInsert(payload.new as Message);
      }
    )
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        onInsert(payload.new as Message);
      }
    )
    .subscribe();
  return channel;
}

export type TypingPayload = {
  user_id: string;
  user_name: string;
  ts: number;
};

/**
 * Typing channel. `publisher` defaults to true. Admins viewing audit pages
 * pass publisher=false so they subscribe but never broadcast.
 */
export function joinTypingChannel(
  conversationId: string,
  onTyping: (p: TypingPayload) => void
): RealtimeChannel {
  const supabase = createSupabaseBrowserClient();
  const channel = supabase.channel(`typing:${conversationId}`, {
    config: { broadcast: { self: false } },
  });
  channel
    .on("broadcast", { event: "typing" }, ({ payload }) => {
      onTyping(payload as TypingPayload);
    })
    .subscribe();
  return channel;
}

export async function broadcastTyping(
  channel: RealtimeChannel,
  payload: TypingPayload
): Promise<void> {
  await channel.send({ type: "broadcast", event: "typing", payload });
}
