import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadConversationsForUser } from "@/lib/chat/queries";
import type { ChatProfile } from "@/lib/chat/types";
import { ConversationList } from "./conversation-list";
import { NewChatDialog } from "./new-chat-dialog";
import { MessageSquare } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ChatIndexPage() {
  const me = await requireUser();
  const supabase = await createSupabaseServerClient();

  const [items, teammatesRes] = await Promise.all([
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

  return (
    <div className="h-[calc(100vh-3.5rem)] md:h-screen -m-6 md:-m-8 flex flex-col md:flex-row">
      <aside className="md:w-80 shrink-0 border-b md:border-b-0 md:border-r border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col">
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
            emptyHint="No conversations yet — start one with the New chat button."
          />
        </div>
      </aside>

      <section className="hidden md:flex flex-1 items-center justify-center bg-[var(--color-canvas)]">
        <div className="text-center max-w-sm">
          <div className="mx-auto size-12 rounded-full bg-[var(--color-brand-100)] text-[var(--color-brand-800)] grid place-items-center mb-4">
            <MessageSquare className="size-5" />
          </div>
          <h3 className="text-lg mb-1">Pick a conversation</h3>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Or start a new chat with a teammate. Messages are realtime, private,
            and visible only to participants.
          </p>
        </div>
      </section>
    </div>
  );
}
