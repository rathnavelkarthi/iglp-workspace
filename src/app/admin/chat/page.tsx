import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadConversationsForAdmin } from "@/lib/chat/queries";
import { ConversationList } from "@/app/app/chat/conversation-list";
import { AdminMessageSearch } from "./admin-search";
import { Eye } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminChatIndexPage() {
  const me = await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const items = await loadConversationsForAdmin(supabase);

  return (
    <div className="h-[calc(100vh-3.5rem)] md:h-screen -m-6 md:-m-8 flex flex-col md:flex-row">
      <aside className="md:w-96 shrink-0 border-b md:border-b-0 md:border-r border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col">
        <header className="px-4 py-3 border-b border-[var(--color-border)]">
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)]">
            Audit · silent
          </p>
          <h2 className="text-base">All conversations</h2>
          <p className="text-[10px] font-mono text-[var(--color-ink-subtle)] mt-1">
            Read-only oversight. Participants are not notified.
          </p>
        </header>
        <AdminMessageSearch />
        <div className="flex-1 overflow-y-auto">
          <ConversationList
            initial={items}
            basePath="/admin/chat"
            viewerId={me.id}
            showUnread={false}
            emptyHint="No conversations in the workspace yet."
          />
        </div>
      </aside>

      <section className="hidden md:flex flex-1 items-center justify-center bg-[var(--color-canvas)]">
        <div className="text-center max-w-sm">
          <div className="mx-auto size-12 rounded-full bg-[var(--color-surface-muted)] border border-[var(--color-border)] text-[var(--color-ink-muted)] grid place-items-center mb-4">
            <Eye className="size-5" />
          </div>
          <h3 className="text-lg mb-1">Pick a conversation</h3>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Open a thread to read its full history. You won&apos;t appear as a
            participant and read receipts won&apos;t change.
          </p>
        </div>
      </section>
    </div>
  );
}
