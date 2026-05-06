"use client";

import { useEffect, useMemo, useState } from "react";
import { formatDistanceToNowStrict } from "date-fns";
import { Search, X } from "lucide-react";
import { NewChatDialog } from "@/app/app/chat/new-chat-dialog";
import {
  loadDockConversations,
  loadDockTeammates,
} from "@/lib/chat/dock-actions";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type {
  ChatProfile,
  ConversationListItem,
} from "@/lib/chat/types";

type Props = {
  viewerId: string;
  fullscreen?: boolean;
  onClose: () => void;
  onPick: (conversationId: string) => void;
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

function titleFor(item: ConversationListItem, viewerId: string): string {
  if (item.conversation.title) return item.conversation.title;
  if (item.conversation.kind === "dm") {
    const other = item.members.find((m) => m.id !== viewerId);
    return other?.full_name ?? other?.email ?? "Direct message";
  }
  return (
    item.members
      .filter((m) => m.id !== viewerId)
      .slice(0, 3)
      .map((m) => m.full_name ?? m.email.split("@")[0])
      .join(", ") || "Group"
  );
}

export function DockPickerPanel({
  viewerId,
  fullscreen = false,
  onClose,
  onPick,
}: Props) {
  const [items, setItems] = useState<ConversationListItem[] | null>(null);
  const [teammates, setTeammates] = useState<ChatProfile[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadDockConversations(), loadDockTeammates()]).then(
      ([list, mates]) => {
        if (cancelled) return;
        setItems(list);
        setTeammates(mates);
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  // Realtime: refresh list on any new message in the user's conversations.
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const ch = supabase
      .channel("dock-picker-stream")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        () => {
          loadDockConversations().then((next) => setItems(next));
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  const filtered = useMemo(() => {
    if (!items) return [];
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const title = titleFor(item, viewerId).toLowerCase();
      if (title.includes(q)) return true;
      const memberMatch = item.members.some((m) => {
        const name = (m.full_name ?? "").toLowerCase();
        return name.includes(q) || m.email.toLowerCase().includes(q);
      });
      if (memberMatch) return true;
      const body = (item.last_message?.body ?? "").toLowerCase();
      return body.includes(q);
    });
  }, [items, query, viewerId]);

  const sizeClasses = fullscreen
    ? "fixed inset-0 w-full h-full rounded-none"
    : "w-[320px] h-[420px] rounded-lg shadow-xl";

  return (
    <div
      className={
        sizeClasses +
        " flex flex-col bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden pointer-events-auto"
      }
      role="dialog"
      aria-label="Chat picker"
    >
      <header className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-[var(--color-border)]">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)]">
            Chat
          </p>
          <h3 className="text-sm">Conversations</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <NewChatDialog
            teammates={teammates}
            viewerId={viewerId}
            onCreated={(id) => onPick(id)}
          />
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] p-1 rounded hover:bg-[var(--color-surface-muted)]"
          >
            <X className="size-4" />
          </button>
        </div>
      </header>

      <div className="px-3 py-2 border-b border-[var(--color-border)]">
        <div className="relative">
          <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations"
            className="w-full pl-7 pr-2.5 py-1.5 text-xs rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] focus:outline-none focus:border-[var(--color-brand-500)]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {items === null ? (
          <p className="px-4 py-8 text-xs italic text-[var(--color-ink-subtle)]">
            Loading conversations…
          </p>
        ) : filtered.length === 0 ? (
          <p className="px-4 py-8 text-xs italic text-[var(--color-ink-subtle)]">
            {items.length === 0
              ? "No conversations yet — start one with the New chat button."
              : "No matches."}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {filtered.map((item) => {
              const title = titleFor(item, viewerId);
              const initials = initialsFor(title);
              const time = item.last_message?.created_at
                ? formatDistanceToNowStrict(
                    new Date(item.last_message.created_at)
                  )
                : "";
              return (
                <li key={item.conversation.id}>
                  <button
                    type="button"
                    onClick={() => onPick(item.conversation.id)}
                    className="w-full flex items-start gap-2.5 px-3 py-2 text-left hover:bg-[var(--color-surface-muted)] transition-colors"
                  >
                    <div
                      className={
                        "size-8 shrink-0 rounded-full grid place-items-center text-[10px] font-mono font-medium " +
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
                            "truncate text-xs " +
                            (item.unread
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
                          "truncate text-[11px] mt-0.5 " +
                          (item.unread
                            ? "text-[var(--color-ink-muted)] font-medium"
                            : "text-[var(--color-ink-subtle)]")
                        }
                      >
                        {previewText(item)}
                      </p>
                    </div>
                    {item.unread ? (
                      <span
                        aria-label="Unread"
                        className="mt-1.5 size-2 shrink-0 rounded-full bg-[var(--color-brand-500)]"
                      />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
