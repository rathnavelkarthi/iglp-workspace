import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  conversationDisplayTitle,
  loadConversation,
  loadConversationsForAdmin,
  loadMessages,
} from "@/lib/chat/queries";
import { ConversationList } from "@/app/app/chat/conversation-list";
import { MessageStream } from "@/app/app/chat/message-stream";
import { AdminMessageSearch } from "../admin-search";

export const dynamic = "force-dynamic";

export default async function AdminChatThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const me = await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const { conversation, members } = await loadConversation(supabase, id);
  if (!conversation) notFound();

  const [messages, items] = await Promise.all([
    loadMessages(supabase, id, 500),
    loadConversationsForAdmin(supabase),
  ]);

  // Title viewer-perspective from "no one in particular" — pick first member as anchor.
  const title = conversationDisplayTitle(
    { conversation, members },
    members[0]?.id ?? null
  );

  return (
    <div className="h-[calc(100vh-3.5rem)] md:h-screen -m-6 md:-m-8 flex">
      <aside className="hidden md:flex md:w-96 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] flex-col">
        <header className="px-4 py-3 border-b border-[var(--color-border)]">
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)]">
            Audit · silent
          </p>
          <h2 className="text-base">All conversations</h2>
        </header>
        <AdminMessageSearch />
        <div className="flex-1 overflow-y-auto">
          <ConversationList
            initial={items}
            basePath="/admin/chat"
            viewerId={me.id}
            showUnread={false}
          />
        </div>
      </aside>

      <section className="flex-1 min-w-0 flex flex-col bg-[var(--color-canvas)]">
        <header className="px-4 sm:px-6 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex items-center gap-3">
          <Link
            href="/admin/chat"
            className="md:hidden text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)]"
            aria-label="Back"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="text-base truncate">{title}</h1>
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-subtle)] truncate">
              {conversation.kind === "dm"
                ? "Direct message"
                : `Group · ${members.length} members`}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface-muted)] border border-[var(--color-border)] px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
            <Eye className="size-3" /> Read-only
          </span>
        </header>

        <MessageStream
          conversationId={id}
          initial={messages}
          members={members}
          viewerId={me.id}
          silentMode
          readOnly
        />

        <div className="border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 sm:px-6 py-3 text-xs italic text-[var(--color-ink-subtle)]">
          Admin oversight — composer disabled, typing & read state untouched.
        </div>
      </section>
    </div>
  );
}
