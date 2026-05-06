"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { loadConversationSnapshot } from "@/lib/chat/dock-actions";
import type { ChatProfile, Conversation } from "@/lib/chat/types";

function displayTitleFor(
  conversation: Conversation,
  members: ChatProfile[],
  viewerId: string
): string {
  if (conversation.title) return conversation.title;
  if (conversation.kind === "dm") {
    const other = members.find((m) => m.id !== viewerId);
    return other?.full_name ?? other?.email ?? "Direct message";
  }
  const names = members
    .filter((m) => m.id !== viewerId)
    .slice(0, 3)
    .map((m) => m.full_name ?? m.email.split("@")[0]);
  return names.length > 0 ? names.join(", ") : "Group";
}

type Props = {
  conversationId: string;
  viewerId: string;
  unread: boolean;
  onExpand: () => void;
  onClose: () => void;
};

function initialsFor(name: string): string {
  return name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}

export function ChatTab({
  conversationId,
  viewerId,
  unread,
  onExpand,
  onClose,
}: Props) {
  const [title, setTitle] = useState<string>("Loading…");

  useEffect(() => {
    let cancelled = false;
    loadConversationSnapshot(conversationId).then((snap) => {
      if (cancelled || !snap.conversation) return;
      setTitle(displayTitleFor(snap.conversation, snap.members, viewerId));
    });
    return () => {
      cancelled = true;
    };
  }, [conversationId, viewerId]);

  const initials = initialsFor(title);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onExpand}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onExpand();
        }
      }}
      className="group relative w-[160px] flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] pl-1.5 pr-2 py-1 shadow-md hover:border-[var(--color-brand-400)] hover:bg-[var(--color-surface-muted)] cursor-pointer transition-colors pointer-events-auto"
    >
      <div className="relative size-7 shrink-0 rounded-full bg-[var(--color-brand-100)] text-[var(--color-brand-800)] grid place-items-center text-[10px] font-mono font-medium">
        {initials || "··"}
        {unread ? (
          <span
            aria-label="Unread"
            className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-[var(--color-brand-500)] ring-2 ring-[var(--color-surface)]"
          />
        ) : null}
      </div>
      <span className="text-xs truncate flex-1 text-[var(--color-ink)]">
        {title}
      </span>
      <button
        type="button"
        aria-label="Close"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="opacity-0 group-hover:opacity-100 text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] transition-opacity"
      >
        <X className="size-3" />
      </button>
    </div>
  );
}
