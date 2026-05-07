"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Minus, X, Maximize2, Loader2 } from "lucide-react";
import { MessageStream } from "@/app/app/chat/message-stream";
import { Composer } from "@/app/app/chat/composer";
import { loadConversationSnapshot } from "@/lib/chat/dock-actions";
import type {
  ChatProfile,
  Conversation,
  MessageWithSender,
} from "@/lib/chat/types";

function displayTitleFor(
  conversation: Conversation,
  members: ChatProfile[],
  viewerId: string,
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
  viewerName: string;
  basePath: "/app/chat" | "/admin/chat";
  onClose: () => void;
  onMinimize: () => void;
  fullscreen?: boolean;
};

type Snapshot = {
  conversation: Conversation | null;
  members: ChatProfile[];
  messages: MessageWithSender[];
  isMember: boolean;
};

function initialsFor(name: string): string {
  return name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}

export function ChatWindow({
  conversationId,
  viewerId,
  viewerName,
  basePath,
  onClose,
  onMinimize,
  fullscreen = false,
}: Props) {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSnap(null);
    setError(null);
    loadConversationSnapshot(conversationId)
      .then((res) => {
        if (cancelled) return;
        if (!res.conversation || !res.isMember) {
          setError(res.error ?? "Conversation not available.");
          return;
        }
        setSnap(res);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("[chat-window] load error:", err);
          setError("Could not load conversation.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  const title = snap?.conversation
    ? displayTitleFor(snap.conversation, snap.members, viewerId)
    : "Loading…";
  const initials = initialsFor(title);

  const sizeClasses = fullscreen
    ? "fixed inset-0 w-full h-full rounded-none"
    : "w-[340px] h-[440px] rounded-lg shadow-xl";

  return (
    <div
      className={
        sizeClasses +
        " flex flex-col bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden pointer-events-auto"
      }
      role="dialog"
      aria-label={`Chat with ${title}`}
    >
      {/* Header */}
      <div
        className="flex items-center gap-2 px-3 py-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] cursor-pointer select-none"
        onClick={(e) => {
          // Click on the header (but not buttons) minimizes.
          if ((e.target as HTMLElement).closest("button,a")) return;
          if (!fullscreen) onMinimize();
        }}
      >
        <div className="size-8 shrink-0 rounded-full bg-[var(--color-brand-100)] text-[var(--color-brand-800)] grid place-items-center text-[10px] font-mono font-medium">
          {initials || "··"}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm truncate text-[var(--color-ink)]">{title}</p>
          {snap?.conversation ? (
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-subtle)] truncate">
              {snap.conversation.kind === "dm"
                ? (snap.members.find((m) => m.id !== viewerId)?.email ?? "")
                : `${snap.members.length} member${
                    snap.members.length === 1 ? "" : "s"
                  }`}
            </p>
          ) : null}
        </div>

        <Link
          href={`${basePath}/${conversationId}`}
          aria-label="Open full view"
          className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] p-1 rounded hover:bg-[var(--color-surface-muted)]"
          onClick={(e) => e.stopPropagation()}
        >
          <Maximize2 className="size-3.5" />
        </Link>
        {fullscreen ? null : (
          <button
            type="button"
            aria-label="Minimize"
            onClick={onMinimize}
            className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] p-1 rounded hover:bg-[var(--color-surface-muted)]"
          >
            <Minus className="size-3.5" />
          </button>
        )}
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] p-1 rounded hover:bg-[var(--color-surface-muted)]"
        >
          <X className="size-3.5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 flex flex-col bg-[var(--color-canvas)]">
        {error ? (
          <div className="flex-1 grid place-items-center px-4 text-center">
            <p className="text-xs text-[var(--color-ink-subtle)] italic">
              {error}
            </p>
          </div>
        ) : !snap ? (
          <div className="flex-1 grid place-items-center">
            <Loader2 className="size-4 animate-spin text-[var(--color-ink-subtle)]" />
          </div>
        ) : (
          <MessageStream
            conversationId={conversationId}
            initial={snap.messages}
            members={snap.members}
            viewerId={viewerId}
            compact
          />
        )}
      </div>

      {/* Footer */}
      {snap && !error ? (
        <Composer
          conversationId={conversationId}
          viewerId={viewerId}
          viewerName={viewerName}
          compact
        />
      ) : null}
    </div>
  );
}
