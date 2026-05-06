"use client";

import { useEffect, useRef, useState } from "react";
import { Paperclip, Send } from "lucide-react";
import { toast } from "sonner";
import { sendMessage, signUploadUrl, markRead } from "@/lib/chat/actions";
import { broadcastTyping, joinTypingChannel } from "@/lib/chat/realtime";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { MAX_ATTACHMENT_BYTES } from "@/lib/chat/types";
import type { RealtimeChannel } from "@supabase/supabase-js";

type Props = {
  conversationId: string;
  viewerId: string;
  viewerName: string;
  /** Tighter spacing + smaller chrome for the floating dock. */
  compact?: boolean;
};

type PendingAttachment = {
  file: File;
  uploading: boolean;
  uploaded: boolean;
  path: string | null;
};

export function Composer({ conversationId, viewerId, viewerName, compact = false }: Props) {
  const [text, setText] = useState("");
  const [pending, setPending] = useState<PendingAttachment | null>(null);
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const lastTypingRef = useRef<number>(0);

  // Mark read on mount.
  useEffect(() => {
    void markRead(conversationId);
  }, [conversationId]);

  // Join typing channel for publishing.
  useEffect(() => {
    const ch = joinTypingChannel(conversationId, () => {});
    channelRef.current = ch;
    return () => {
      const supabase = createSupabaseBrowserClient();
      supabase.removeChannel(ch);
      channelRef.current = null;
    };
  }, [conversationId]);

  function publishTyping() {
    const now = Date.now();
    if (now - lastTypingRef.current < 900) return;
    lastTypingRef.current = now;
    const ch = channelRef.current;
    if (!ch) return;
    void broadcastTyping(ch, {
      user_id: viewerId,
      user_name: viewerName,
      ts: now,
    });
  }

  async function handleFile(file: File) {
    if (file.size > MAX_ATTACHMENT_BYTES) {
      toast.error("File too large (10MB max).");
      return;
    }
    const isImage = file.type.startsWith("image/");
    setPending({ file, uploading: true, uploaded: false, path: null });

    const signed = await signUploadUrl(
      conversationId,
      file.name,
      file.type || "application/octet-stream",
      file.size
    );
    if (signed.error || !signed.url) {
      toast.error(signed.error ?? "Upload failed");
      setPending(null);
      return;
    }

    try {
      const putRes = await fetch(signed.url, {
        method: "PUT",
        headers: {
          "Content-Type": file.type || "application/octet-stream",
          "x-upsert": "false",
        },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(`Upload HTTP ${putRes.status}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
      setPending(null);
      return;
    }

    setPending({
      file,
      uploading: false,
      uploaded: true,
      path: signed.path,
    });
    void isImage; // file kind already encoded in send
  }

  async function handleSend() {
    if (sending) return;
    const body = text.trim();
    if (!body && !pending?.path) return;

    setSending(true);
    try {
      const att = pending?.path
        ? {
            path: pending.path,
            name: pending.file.name,
            size: pending.file.size,
            kind: (pending.file.type.startsWith("image/") ? "image" : "file") as
              | "image"
              | "file",
          }
        : null;

      const r = await sendMessage(conversationId, body, att);
      if (r.error) {
        toast.error(r.error);
      } else {
        setText("");
        setPending(null);
        if (fileRef.current) fileRef.current.value = "";
      }
    } finally {
      setSending(false);
      // refocus
      requestAnimationFrame(() => taRef.current?.focus());
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void handleSend();
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    } else {
      publishTyping();
    }
  }

  function onPaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const items = Array.from(e.clipboardData.files ?? []);
    if (items.length > 0) {
      e.preventDefault();
      void handleFile(items[0]);
    }
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) void handleFile(f);
  }

  return (
    <div
      className={
        "border-t border-[var(--color-border)] bg-[var(--color-surface)] " +
        (compact ? "px-2.5 py-2" : "px-4 sm:px-6 py-3")
      }
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
    >
      {pending ? (
        <div className="mb-2 flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-2 text-xs">
          <Paperclip className="size-3.5 text-[var(--color-ink-subtle)]" />
          <span className="font-mono truncate flex-1">{pending.file.name}</span>
          <span className="text-[var(--color-ink-subtle)] font-mono">
            {pending.uploading
              ? "uploading…"
              : pending.uploaded
                ? "ready"
                : ""}
          </span>
          <button
            type="button"
            onClick={() => {
              setPending(null);
              if (fileRef.current) fileRef.current.value = "";
            }}
            className="text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] font-mono"
          >
            ×
          </button>
        </div>
      ) : null}

      <div className="flex items-end gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label="Attach file"
          className={
            (compact ? "size-8 " : "size-9 ") +
            "grid place-items-center rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)] transition-colors"
          }
        >
          <Paperclip className={compact ? "size-3.5" : "size-4"} />
        </button>
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
          }}
        />

        <textarea
          ref={taRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            publishTyping();
          }}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          placeholder={compact ? "Message…" : "Type a message…  (Enter to send, Shift+Enter for newline)"}
          rows={1}
          className={
            "flex-1 resize-none rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:outline-none focus:border-[var(--color-brand-500)] " +
            (compact ? "px-2.5 py-1.5 text-[13px] max-h-28" : "px-3 py-2 text-sm max-h-40")
          }
        />

        <button
          type="button"
          onClick={handleSend}
          disabled={
            sending || (!text.trim() && !pending?.uploaded) || pending?.uploading
          }
          className={
            "inline-flex items-center gap-1.5 rounded-md bg-[var(--color-brand-700)] text-white font-medium hover:bg-[var(--color-brand-800)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors " +
            (compact ? "h-8 px-2 text-xs" : "h-9 px-3 text-sm")
          }
          aria-label="Send"
        >
          <Send className="size-3.5" />
          {compact ? null : "Send"}
        </button>
      </div>
    </div>
  );
}
