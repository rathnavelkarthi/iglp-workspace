"use client";

import { MessageCircle } from "lucide-react";

type Props = {
  unreadCount: number;
  active: boolean;
  onClick: () => void;
};

export function DockLauncher({ unreadCount, active, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={
        unreadCount > 0
          ? `Open chat (${unreadCount} unread)`
          : "Open chat"
      }
      aria-expanded={active}
      className={
        "relative size-14 grid place-items-center rounded-full text-white shadow-lg transition-all pointer-events-auto " +
        "bg-[var(--color-brand-700)] hover:bg-[var(--color-brand-800)] " +
        (active
          ? "ring-2 ring-[var(--color-brand-300)] ring-offset-2 ring-offset-[var(--color-canvas)]"
          : "")
      }
    >
      <MessageCircle className="size-6" />
      {unreadCount > 0 ? (
        <span
          aria-hidden
          className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1 grid place-items-center rounded-full bg-[var(--color-danger,#dc2626)] text-white text-[10px] font-mono font-medium ring-2 ring-[var(--color-canvas)]"
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      ) : null}
    </button>
  );
}
