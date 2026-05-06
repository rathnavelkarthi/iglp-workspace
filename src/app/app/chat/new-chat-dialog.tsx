"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MessageSquarePlus, Users, X } from "lucide-react";
import { createDm, createGroup } from "@/lib/chat/actions";
import type { ChatProfile } from "@/lib/chat/types";

type Props = {
  teammates: ChatProfile[];
  viewerId: string;
  /**
   * If provided, called with the new conversation id INSTEAD of routing to the
   * full chat page. Used by the floating chat dock so creating a chat opens a
   * window in place rather than navigating away.
   */
  onCreated?: (conversationId: string) => void;
};

export function NewChatDialog({ teammates, viewerId, onCreated }: Props) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"dm" | "group">("dm");
  const [query, setQuery] = useState("");
  const [groupTitle, setGroupTitle] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const router = useRouter();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Server already excludes self + inactive; admins are intentionally INCLUDED
    // so employees can DM them. Match name OR email, case-insensitive.
    return teammates.filter((m) => {
      if (m.id === viewerId) return false; // defense in depth
      if (!q) return true;
      const name = (m.full_name ?? "").toLowerCase();
      const email = m.email.toLowerCase();
      return name.includes(q) || email.includes(q);
    });
  }, [query, teammates, viewerId]);

  function reset() {
    setQuery("");
    setPicked([]);
    setGroupTitle("");
    setTab("dm");
  }

  function close() {
    setOpen(false);
    reset();
  }

  function startDm(otherId: string) {
    start(async () => {
      const r = await createDm(otherId);
      if (r.error || !r.conversationId) {
        toast.error(r.error ?? "Could not start chat");
        return;
      }
      close();
      if (onCreated) onCreated(r.conversationId);
      else router.push(`/app/chat/${r.conversationId}`);
    });
  }

  function startGroup() {
    if (picked.length === 0) {
      toast.error("Pick at least one teammate.");
      return;
    }
    if (!groupTitle.trim()) {
      toast.error("Give the group a name.");
      return;
    }
    start(async () => {
      const r = await createGroup(picked, groupTitle.trim());
      if (r.error || !r.conversationId) {
        toast.error(r.error ?? "Could not create group");
        return;
      }
      close();
      if (onCreated) onCreated(r.conversationId);
      else router.push(`/app/chat/${r.conversationId}`);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-md bg-[var(--color-brand-700)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--color-brand-800)] transition-colors"
      >
        <MessageSquarePlus className="size-3.5" />
        New chat
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[color:rgb(0_0_0/0.4)] p-4"
          onClick={close}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] shadow-md"
          >
            <header className="flex items-center justify-between gap-4 border-b border-[var(--color-border)] px-4 py-3">
              <h3 className="text-base">New chat</h3>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)]"
              >
                <X className="size-4" />
              </button>
            </header>

            <div className="flex border-b border-[var(--color-border)] text-xs font-mono">
              {(["dm", "group"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={
                    "flex-1 px-4 py-2.5 uppercase tracking-wider transition-colors " +
                    (tab === t
                      ? "text-[var(--color-brand-700)] border-b-2 border-[var(--color-brand-600)] -mb-px"
                      : "text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)]")
                  }
                >
                  {t === "dm" ? "Direct" : (
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3" /> Group
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="p-4 space-y-3">
              {tab === "group" ? (
                <input
                  type="text"
                  value={groupTitle}
                  onChange={(e) => setGroupTitle(e.target.value)}
                  placeholder="Group name"
                  className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-brand-500)]"
                />
              ) : null}

              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search teammates by name or email"
                className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-brand-500)]"
              />

              <div className="max-h-72 overflow-y-auto rounded-md border border-[var(--color-border)] divide-y divide-[var(--color-border)]">
                {filtered.length === 0 ? (
                  <p className="px-3 py-6 text-center text-xs italic text-[var(--color-ink-subtle)]">
                    No matches.
                  </p>
                ) : (
                  filtered.map((m) => {
                    const checked = picked.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          if (tab === "dm") {
                            startDm(m.id);
                          } else {
                            setPicked((curr) =>
                              checked
                                ? curr.filter((x) => x !== m.id)
                                : [...curr, m.id]
                            );
                          }
                        }}
                        className={
                          "w-full flex items-center gap-3 px-3 py-2 text-left transition-colors " +
                          (checked
                            ? "bg-[var(--color-brand-50)]"
                            : "hover:bg-[var(--color-surface-muted)]")
                        }
                      >
                        <div className="size-8 rounded-full bg-[var(--color-brand-100)] text-[var(--color-brand-800)] grid place-items-center text-[10px] font-mono font-medium">
                          {(m.full_name ?? m.email)
                            .split(/[\s@._-]+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((s) => s[0]?.toUpperCase())
                            .join("")}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm truncate flex items-center gap-2">
                            <span className="truncate">{m.full_name ?? m.email}</span>
                            {m.role === "admin" ? (
                              <span className="shrink-0 inline-flex items-center rounded-full border border-[var(--color-brand-200)] bg-[var(--color-brand-50)] px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider text-[var(--color-brand-800)]">
                                admin
                              </span>
                            ) : null}
                          </p>
                          <p className="text-[10px] font-mono text-[var(--color-ink-subtle)] truncate">
                            {m.email}
                            {m.department ? ` · ${m.department}` : ""}
                          </p>
                        </div>
                        {tab === "group" ? (
                          <span
                            aria-hidden
                            className={
                              "size-4 rounded border " +
                              (checked
                                ? "bg-[var(--color-brand-700)] border-[var(--color-brand-700)] grid place-items-center text-white text-[10px]"
                                : "border-[var(--color-border-strong)]")
                            }
                          >
                            {checked ? "✓" : ""}
                          </span>
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>

              {tab === "group" ? (
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={close}
                    className="text-xs font-mono text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] px-2 py-1.5"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={startGroup}
                    disabled={pending}
                    className="text-xs font-medium rounded-md bg-[var(--color-brand-700)] text-white px-3 py-1.5 hover:bg-[var(--color-brand-800)] disabled:opacity-50"
                  >
                    {pending
                      ? "Creating…"
                      : `Create group${picked.length ? ` (${picked.length})` : ""}`}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
