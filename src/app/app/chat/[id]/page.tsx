import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  conversationDisplayTitle,
  loadConversation,
  loadConversationsForUser,
  loadMessages,
} from "@/lib/chat/queries";
import type { ChatProfile } from "@/lib/chat/types";
import { ConversationList } from "../conversation-list";
import { NewChatDialog } from "../new-chat-dialog";
import { MessageStream } from "../message-stream";
import { Composer } from "../composer";

export const dynamic = "force-dynamic";

export default async function ChatThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const me = await requireUser();
  const supabase = await createSupabaseServerClient();

  const { conversation, members } = await loadConversation(supabase, id);
  if (!conversation) redirect("/app/chat?notfound=1");

  // Caller must be a member (employee app — admins use /admin/chat).
  const isMember = members.some((m) => m.id === me.id);
  if (!isMember) redirect("/app/chat?notfound=1");

  const [messages, items, teammatesRes] = await Promise.all([
    loadMessages(supabase, id),
    loadConversationsForUser(supabase, me.id),
    supabase
      .from("profiles")
      .select("id, full_name, email, avatar_url, department, role")
      .eq("is_active", true)
      .neq("id", me.id)
      .order("full_name", { ascending: true, nullsFirst: false })
      .order("email", { ascending: true }),
  ]);

  const teammates = (teammatesRes.data ?? []) as ChatProfile[];
  const title = conversationDisplayTitle({ conversation, members }, me.id);
  const subtitle =
    conversation.kind === "dm"
      ? members.find((m) => m.id !== me.id)?.email ?? ""
      : `${members.length} member${members.length === 1 ? "" : "s"}`;

  return (
    <div className="h-[calc(100vh-3.5rem)] md:h-screen -m-6 md:-m-8 flex">
      <aside className="hidden md:flex md:w-80 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] flex-col">
        <header className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)]">
              Chat
            </p>
            <h2 className="text-base">Conversations</h2>
          </div>
          <NewChatDialog teammates={teammates} viewerId={me.id} />
        </header>
        <div className="flex-1 overflow-y-auto">
          <ConversationList
            initial={items}
            basePath="/app/chat"
            viewerId={me.id}
          />
        </div>
      </aside>

      <section className="flex-1 min-w-0 flex flex-col bg-[var(--color-canvas)]">
        <header className="px-4 sm:px-6 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex items-center gap-3">
          <Link
            href="/app/chat"
            className="md:hidden text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)]"
            aria-label="Back to conversations"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-base truncate">{title}</h1>
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-subtle)] truncate">
              {subtitle}
            </p>
          </div>
        </header>

        <MessageStream
          conversationId={id}
          initial={messages}
          members={members}
          viewerId={me.id}
        />

        <Composer
          conversationId={id}
          viewerId={me.id}
          viewerName={me.full_name ?? me.email}
        />
      </section>
    </div>
  );
}
