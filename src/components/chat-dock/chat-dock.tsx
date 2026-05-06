"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useDockStore } from "./dock-store";
import { DockLauncher } from "./dock-launcher";
import { DockPickerPanel } from "./dock-picker-panel";
import { ChatWindow } from "./chat-window";
import { ChatTab } from "./chat-tab";
import { loadDockConversations } from "@/lib/chat/dock-actions";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { ConversationListItem } from "@/lib/chat/types";

type Props = {
  viewerId: string;
  viewerName: string;
  viewerRole: "admin" | "employee";
};

const MOBILE_QUERY = "(max-width: 1023.98px)";
const DESKTOP_MAX_WINDOWS = 4;
const MOBILE_MAX_WINDOWS = 1;

export function ChatDock({ viewerId, viewerName, viewerRole }: Props) {
  const pathname = usePathname() ?? "";
  const { state, togglePicker, openConversation, closeConversation, setMinimized } =
    useDockStore(viewerId);

  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const dockRef = useRef<HTMLDivElement | null>(null);

  // Hide on admin oversight pages — they own the screen.
  // Also hide on the employee full-page chat to avoid double composer/state.
  const hidden =
    pathname.startsWith("/admin/chat") || pathname.startsWith("/app/chat");

  // Track viewport for mobile vs desktop behavior.
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const maxWindows = isMobile ? MOBILE_MAX_WINDOWS : DESKTOP_MAX_WINDOWS;

  // Load conversation list (used for unread badge & realtime updates).
  useEffect(() => {
    if (hidden) return;
    let cancelled = false;
    loadDockConversations().then((list) => {
      if (!cancelled) setConversations(list);
    });
    const supabase = createSupabaseBrowserClient();
    const ch = supabase
      .channel("dock-unread-stream")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        () => {
          loadDockConversations().then((list) => {
            if (!cancelled) setConversations(list);
          });
        }
      )
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(ch);
    };
  }, [hidden]);

  const unreadByConvo = useMemo(() => {
    const m = new Map<string, boolean>();
    for (const c of conversations) m.set(c.conversation.id, c.unread);
    return m;
  }, [conversations]);

  const totalUnread = useMemo(
    () => conversations.reduce((acc, c) => acc + (c.unread ? 1 : 0), 0),
    [conversations]
  );

  // Click outside to close the picker panel.
  useEffect(() => {
    if (!state.pickerOpen) return;
    function onDocClick(e: MouseEvent) {
      const node = dockRef.current;
      if (!node) return;
      if (e.target instanceof Node && node.contains(e.target)) return;
      togglePicker(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [state.pickerOpen, togglePicker]);

  if (hidden) return null;

  const basePath: "/app/chat" | "/admin/chat" =
    viewerRole === "admin" ? "/admin/chat" : "/app/chat";

  // Split open windows into expanded (display) and minimized (tab pills).
  const expanded = state.openWindows.filter((w) => !w.minimized);
  const minimized = state.openWindows.filter((w) => w.minimized);

  // On mobile, only one expanded window is allowed.
  const visibleExpanded = isMobile ? expanded.slice(-1) : expanded;
  const overflowExpanded = isMobile ? expanded.slice(0, -1) : [];

  return (
    <div
      ref={dockRef}
      className="fixed bottom-0 right-0 z-50 pointer-events-none"
      data-chat-dock
    >
      {/* Expanded chat windows: anchor right, sit to the left of the launcher. */}
      <div
        className={
          "fixed bottom-4 right-[88px] flex items-end gap-3 pointer-events-none " +
          (isMobile ? "left-0 right-0 bottom-0" : "")
        }
      >
        {visibleExpanded.map((w) => (
          <ChatWindow
            key={w.conversationId}
            conversationId={w.conversationId}
            viewerId={viewerId}
            viewerName={viewerName}
            basePath={basePath}
            fullscreen={isMobile}
            onMinimize={() => setMinimized(w.conversationId, true)}
            onClose={() => closeConversation(w.conversationId)}
          />
        ))}
      </div>

      {/* Tab pills: stack ABOVE the launcher (and any mobile-overflow windows
          fall back to a tab pill). */}
      <div
        className={
          "fixed right-4 flex flex-col items-end gap-2 pointer-events-none " +
          (isMobile ? "bottom-[88px]" : "bottom-[80px]")
        }
      >
        {[...minimized, ...overflowExpanded].map((w) => (
          <ChatTab
            key={w.conversationId}
            conversationId={w.conversationId}
            viewerId={viewerId}
            unread={!!unreadByConvo.get(w.conversationId)}
            onExpand={() => openConversation(w.conversationId, maxWindows)}
            onClose={() => closeConversation(w.conversationId)}
          />
        ))}
      </div>

      {/* Picker panel sits right above the launcher. */}
      {state.pickerOpen ? (
        <div
          className={
            isMobile
              ? "fixed inset-0"
              : "fixed bottom-[80px] right-4"
          }
        >
          <DockPickerPanel
            viewerId={viewerId}
            fullscreen={isMobile}
            onClose={() => togglePicker(false)}
            onPick={(id) => openConversation(id, maxWindows)}
          />
        </div>
      ) : null}

      {/* Launcher pinned bottom-right. */}
      <div className="fixed bottom-4 right-4">
        <DockLauncher
          unreadCount={totalUnread}
          active={state.pickerOpen}
          onClick={() => togglePicker()}
        />
      </div>
    </div>
  );
}
