"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatDistanceToNowStrict } from "date-fns";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { ConversationListItem } from "@/lib/chat/types";

type Props = {
  initial: ConversationListItem[];
  basePath: "/app/chat" | "/admin/chat";
  viewerId: string;
  showUnread?: boolean;
  emptyHint?: string;
};

function initialsFor(name: string): string {
  return name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}

function previewText(item: ConversationListItem): string {
  const m = item.last_message;
  if (!m) return "No messages yet";
  if (m.deleted_at) return "[deleted]";
  if (m.kind === "image") return "Image";
  if (m.kind === "file") return "Attachment";
  return m.body || "…";
}

export function ConversationList({
  initial,
  basePath,
  viewerId,
  showUnread = true,
  emptyHint,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [items, setItems] = useState<ConversationListItem[]>(initial);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const ch = supabase
      .channel("chat-list-stream")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const next = payload.new as {
            conversation_id: string;
            id: string;
            body: string;
            kind: "text" | "image" | "file";
            created_at: string;
            sender_id: string | null;
            deleted_at: string | null;
          };
          setItems((curr) => {
            const idx = curr.findIndex((c) => c.conversation.id === next.conversation_id);
            if (idx === -1) {
              // Brand-new conversation arrived (e.g. someone just DM'd us).
              // Pull a fresh server-rendered list so all derived fields (members,
              // titles, unread state) come back consistent.
              router.refresh();
              return curr;
            }
            const updated: ConversationListItem = {
              ...curr[idx],
              conversation: { ...curr[idx].conversation, last_message_at: next.created_at },
              last_message: {
                id: next.id,
                body: next.body,
                kind: next.kind,
                created_at: next.created_at,
                sender_id: next.sender_id,
                deleted_at: next.deleted_at,
              },
              unread:
                showUnread &&
                next.sender_id !== viewerId &&
                new Date(next.created_at).getTime() >
                  new Date(curr[idx].last_read_at).getTime(),
            };
            const rest = curr.filter((c, i) => i !== idx);
            return [updated, ...rest];
          });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [showUnread, viewerId, router]);

  if (items.length === 0) {
    return (
      <div className="px-4 py-8 text-sm text-[var(--color-ink-subtle)] italic">
        {emptyHint ?? "No conversations yet."}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[var(--color-border)]">
      {items.map((item) => {
        const href = `${basePath}/${item.conversation.id}`;
        const active = pathname === href || pathname?.startsWith(href + "/");
        const title =
          item.conversation.title ??
          (item.conversation.kind === "dm"
            ? item.members.find((m) => m.id !== viewerId)?.full_name ??
              item.members.find((m) => m.id !== viewerId)?.email ??
              "Direct message"
            : item.members
                .filter((m) => m.id !== viewerId)
                .slice(0, 3)
                .map((m) => m.full_name ?? m.email.split("@")[0])
                .join(", ") || "Group");
        const initials = initialsFor(title);
        const time = item.last_message?.created_at
          ? formatDistanceToNowStrict(new Date(item.last_message.created_at), {
              addSuffix: false,
            })
          : "";

        return (
          <li key={item.conversation.id}>
            <Link
              href={href}
              className={
                "flex items-start gap-3 px-3 py-3 transition-colors " +
                (active
                  ? "bg-[var(--color-brand-50)]"
                  : "hover:bg-[var(--color-surface-muted)]")
              }
            >
              <div
                className={
                  "size-9 shrink-0 rounded-full grid place-items-center text-xs font-mono font-medium " +
                  (item.conversation.kind === "dm"
                    ? "bg-[var(--color-brand-100)] text-[var(--color-brand-800)]"
                    : "bg-[var(--color-surface-muted)] text-[var(--color-ink-muted)] border border-[var(--color-border)]")
                }
              >
                {initials || "··"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <p
                    className={
                      "truncate text-sm " +
                      (item.unread && showUnread
                        ? "font-medium text-[var(--color-ink)]"
                        : "text-[var(--color-ink)]")
                    }
                  >
                    {title}
                  </p>
                  {time ? (
                    <span className="ml-auto shrink-0 text-[10px] font-mono text-[var(--color-ink-subtle)]">
                      {time}
                    </span>
                  ) : null}
                </div>
                <p
                  className={
                    "truncate text-xs mt-0.5 " +
                    (item.unread && showUnread
                      ? "text-[var(--color-ink-muted)] font-medium"
                      : "text-[var(--color-ink-subtle)]")
                  }
                >
                  {previewText(item)}
                </p>
              </div>
              {item.unread && showUnread ? (
                <span
                  aria-label="Unread"
                  className="mt-1.5 size-2 shrink-0 rounded-full bg-[var(--color-brand-500)]"
                />
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
