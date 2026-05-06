"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  joinTypingChannel,
  subscribeToMessages,
  type TypingPayload,
} from "@/lib/chat/realtime";
import { signReadUrl, deleteMessage, editMessage } from "@/lib/chat/actions";
import type { ChatProfile, MessageWithSender } from "@/lib/chat/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Props = {
  conversationId: string;
  initial: MessageWithSender[];
  members: ChatProfile[];
  viewerId: string;
  /** When true, suppress the typing channel (admin-only oversight). */
  silentMode?: boolean;
  /** When true, render the read-only audit view (no edit/delete actions). */
  readOnly?: boolean;
  /** Tighter spacing + smaller chrome for the floating dock. */
  compact?: boolean;
};

function initialsFor(name: string): string {
  return name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}

export function MessageStream({
  conversationId,
  initial,
  members,
  viewerId,
  silentMode = false,
  readOnly = false,
  compact = false,
}: Props) {
  const [messages, setMessages] = useState<MessageWithSender[]>(initial);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [typing, setTyping] = useState<TypingPayload[]>([]);

  const profileById = useMemo(() => {
    const map = new Map<string, ChatProfile>();
    for (const m of members) map.set(m.id, m);
    return map;
  }, [members]);

  // Subscribe to messages
  useEffect(() => {
    const ch = subscribeToMessages(conversationId, (m) => {
      setMessages((curr) => {
        const idx = curr.findIndex((x) => x.id === m.id);
        const sender = m.sender_id ? profileById.get(m.sender_id) ?? null : null;
        const enriched: MessageWithSender = { ...m, sender };
        if (idx >= 0) {
          const next = [...curr];
          next[idx] = enriched;
          return next;
        }
        return [...curr, enriched];
      });
    });
    return () => {
      const supabase = createSupabaseBrowserClient();
      supabase.removeChannel(ch);
    };
  }, [conversationId, profileById]);

  // Typing — subscribe always; publish only if not in silent mode (composer
  // owns publishing). Here we just collect.
  useEffect(() => {
    const ch = joinTypingChannel(conversationId, (p) => {
      if (p.user_id === viewerId) return;
      setTyping((curr) => {
        const next = curr.filter((x) => x.user_id !== p.user_id);
        next.push(p);
        return next;
      });
    });
    const tick = window.setInterval(() => {
      const cutoff = Date.now() - 3500;
      setTyping((curr) => curr.filter((p) => p.ts >= cutoff));
    }, 1000);
    return () => {
      const supabase = createSupabaseBrowserClient();
      supabase.removeChannel(ch);
      window.clearInterval(tick);
    };
  }, [conversationId, viewerId]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    // Wait a tick so layout settles
    requestAnimationFrame(() => {
      node.scrollTop = node.scrollHeight;
    });
  }, [messages.length]);

  const visibleTyping = silentMode
    ? []
    : typing.filter((p) => Date.now() - p.ts < 3000);

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div
        ref={scrollRef}
        className={
          "flex-1 overflow-y-auto " +
          (compact ? "px-3 py-3 space-y-1.5" : "px-4 sm:px-6 py-6 space-y-2")
        }
      >
        {messages.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-subtle)] italic text-center py-12">
            No messages yet — say hello.
          </p>
        ) : null}
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const isMe = m.sender_id === viewerId;
          const sameSender = prev && prev.sender_id === m.sender_id;
          const gap = !sameSender;
          return (
            <MessageBubble
              key={m.id}
              message={m}
              isMe={isMe}
              showHeader={gap}
              readOnly={readOnly}
              profileById={profileById}
            />
          );
        })}
      </div>

      <div
        className={
          (compact ? "px-3 h-5 text-[10px]" : "px-6 h-6 text-xs") +
          " font-mono text-[var(--color-ink-subtle)]"
        }
      >
        {visibleTyping.length > 0
          ? `${visibleTyping
              .map((p) => p.user_name)
              .join(", ")} ${visibleTyping.length === 1 ? "is" : "are"} typing…`
          : ""}
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  isMe,
  showHeader,
  readOnly,
  profileById,
}: {
  message: MessageWithSender;
  isMe: boolean;
  showHeader: boolean;
  readOnly: boolean;
  profileById: Map<string, ChatProfile>;
}) {
  const sender =
    message.sender ??
    (message.sender_id ? profileById.get(message.sender_id) ?? null : null);
  const senderName =
    sender?.full_name ?? sender?.email?.split("@")[0] ?? "Former teammate";
  const initials = initialsFor(senderName);
  const isDeleted = !!message.deleted_at;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.body);

  async function handleEdit() {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === message.body.trim()) {
      setEditing(false);
      return;
    }
    const r = await editMessage(message.id, trimmed);
    if (!r.ok) toast.error(r.error ?? "Failed to edit");
    setEditing(false);
  }

  async function handleDelete() {
    if (!confirm("Delete this message?")) return;
    const r = await deleteMessage(message.id);
    if (!r.ok) toast.error(r.error ?? "Failed to delete");
  }

  return (
    <div
      className={
        "flex gap-3 " + (showHeader ? "mt-3" : "mt-0.5") + (isMe ? " flex-row-reverse" : "")
      }
    >
      <div className="w-8 shrink-0 flex justify-center">
        {showHeader ? (
          <div
            className={
              "size-8 rounded-full grid place-items-center text-[10px] font-mono font-medium " +
              (isMe
                ? "bg-[var(--color-brand-700)] text-white"
                : "bg-[var(--color-brand-100)] text-[var(--color-brand-800)]")
            }
          >
            {initials || "··"}
          </div>
        ) : null}
      </div>

      <div className={"min-w-0 max-w-[70%] " + (isMe ? "items-end text-right" : "")}>
        {showHeader ? (
          <div
            className={
              "flex items-baseline gap-2 mb-1 " + (isMe ? "justify-end" : "")
            }
          >
            <p className="text-xs font-medium text-[var(--color-ink)]">{senderName}</p>
            <p className="text-[10px] font-mono text-[var(--color-ink-subtle)]">
              {format(new Date(message.created_at), "MMM d, h:mm a")}
            </p>
          </div>
        ) : null}

        <div
          className={
            "group relative inline-block rounded-lg px-3 py-2 text-sm break-words text-left " +
            (isMe
              ? "bg-[var(--color-brand-700)] text-white"
              : "bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-ink)]")
          }
        >
          {isDeleted ? (
            <em className="italic opacity-70">[deleted]</em>
          ) : editing ? (
            <div className="flex flex-col gap-2 min-w-[240px]">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={2}
                className="w-full text-sm rounded border border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-ink)] px-2 py-1"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setDraft(message.body);
                  }}
                  className="text-xs font-mono text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleEdit}
                  className="text-xs font-mono text-[var(--color-brand-700)] hover:underline"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <>
              {message.body ? (
                <p className="whitespace-pre-wrap">{message.body}</p>
              ) : null}
              {message.kind !== "text" && message.attachment_path ? (
                <Attachment
                  path={message.attachment_path}
                  name={message.attachment_name ?? "Attachment"}
                  size={message.attachment_size}
                  isImage={message.kind === "image"}
                  invertText={isMe}
                />
              ) : null}
              {message.edited_at ? (
                <span
                  className={
                    "ml-2 text-[10px] font-mono opacity-70 " +
                    (isMe ? "text-white" : "text-[var(--color-ink-subtle)]")
                  }
                >
                  (edited)
                </span>
              ) : null}
            </>
          )}

          {!readOnly && isMe && !isDeleted && !editing ? (
            <div
              className={
                "absolute -top-3 right-1 hidden group-hover:flex items-center gap-1 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-1 py-0.5 shadow-sm"
              }
            >
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="text-[10px] font-mono text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] px-1"
              >
                edit
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="text-[10px] font-mono text-[var(--color-danger)] hover:underline px-1"
              >
                delete
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Attachment({
  path,
  name,
  size,
  isImage,
  invertText,
}: {
  path: string;
  name: string;
  size: number | null;
  isImage: boolean;
  invertText: boolean;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    signReadUrl(path)
      .then((r) => {
        if (cancelled) return;
        if (r.url) setUrl(r.url);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  if (isImage) {
    return (
      <div className="mt-2 max-w-xs">
        {loading ? (
          <div className="h-32 w-48 rounded bg-[var(--color-surface-muted)] animate-pulse" />
        ) : url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={name}
            className="max-h-72 rounded border border-[var(--color-border)]"
          />
        ) : (
          <p className="text-xs italic opacity-70">Image unavailable</p>
        )}
      </div>
    );
  }

  return (
    <a
      href={url ?? "#"}
      target="_blank"
      rel="noopener noreferrer"
      className={
        "mt-2 inline-flex items-center gap-2 text-xs underline " +
        (invertText
          ? "text-white"
          : "text-[var(--color-brand-700)]")
      }
    >
      <span aria-hidden>📎</span>
      <span className="truncate max-w-[200px]">{name}</span>
      {size ? (
        <span className="opacity-70 font-mono">
          {size > 1024 * 1024
            ? `${(size / (1024 * 1024)).toFixed(1)}MB`
            : `${Math.max(1, Math.round(size / 1024))}KB`}
        </span>
      ) : null}
    </a>
  );
}
