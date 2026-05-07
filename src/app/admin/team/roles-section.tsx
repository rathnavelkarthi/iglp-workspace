"use client";

import {
  useActionState,
  useTransition,
  useRef,
  useState,
  useEffect,
} from "react";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, Check, X, Loader2 } from "lucide-react";
import {
  createRole,
  renameRole,
  deleteRole,
} from "@/lib/roles/actions";

type Role = { id: string; name: string; description: string | null };
type RolesSectionProps = { roles: Role[] };

export function RolesSection({ roles }: RolesSectionProps) {
  // --- create role via useActionState ---
  const [createState, createAction, createPending] = useActionState(
    createRole,
    null
  );

  // --- rename / delete via useTransition ---
  const [isPending, startTransition] = useTransition();

  // inline-edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  // 2-click delete confirm
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // brief saved indicator after rename
  const [savedId, setSavedId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const addFormRef = useRef<HTMLFormElement>(null);

  // toast + reset add-form on createRole result
  useEffect(() => {
    if (!createState) return;
    if (createState.ok) {
      toast.success(createState.message);
      addFormRef.current?.reset();
    } else {
      toast.error(createState.message);
    }
  }, [createState]);

  // focus the rename input when it mounts
  useEffect(() => {
    if (editingId) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editingId]);

  // cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    };
  }, []);

  function startEdit(role: Role) {
    setEditingId(role.id);
    setEditValue(role.name);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditValue("");
  }

  function saveEdit(role: Role) {
    const trimmed = editValue.trim();
    if (!trimmed || trimmed === role.name) {
      cancelEdit();
      return;
    }
    const fd = new FormData();
    fd.set("id", role.id);
    fd.set("name", trimmed);
    startTransition(async () => {
      const res = await renameRole(null, fd);
      if (res.ok) {
        toast.success(res.message);
        setSavedId(role.id);
        setTimeout(() => setSavedId((cur) => (cur === role.id ? null : cur)), 2000);
      } else {
        toast.error(res.message);
      }
      setEditingId(null);
    });
  }

  function handleDelete(id: string) {
    if (confirmingId !== id) {
      // first click: start confirmation window
      setConfirmingId(id);
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = setTimeout(() => setConfirmingId(null), 3000);
      return;
    }
    // second click: execute delete
    if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    setConfirmingId(null);
    startTransition(async () => {
      const res = await deleteRole(id);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    });
  }

  const busy = createPending || isPending;

  return (
    <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <h3 className="text-sm font-semibold text-[var(--color-ink)] mb-0.5">
        Role labels
      </h3>
      <p className="text-xs text-[var(--color-ink-subtle)] mb-4 leading-relaxed">
        Custom display names. These don&apos;t affect permissions.
      </p>

      {/* Roles list */}
      {roles.length === 0 ? (
        <p className="text-xs italic text-[var(--color-ink-subtle)] mb-4">
          No roles yet.
        </p>
      ) : (
        <ul className="space-y-0.5 mb-4">
          {roles.map((role) => (
            <li
              key={role.id}
              className="group flex items-center gap-1.5 rounded-md px-2 py-1.5 hover:bg-[var(--color-surface-muted)] transition-colors"
            >
              {editingId === role.id ? (
                /* ── inline rename editor ── */
                <>
                  <input
                    ref={inputRef}
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        saveEdit(role);
                      }
                      if (e.key === "Escape") cancelEdit();
                    }}
                    onBlur={() => saveEdit(role)}
                    disabled={isPending}
                    className="flex-1 min-w-0 bg-transparent border-b border-[var(--color-brand-500)] text-sm text-[var(--color-ink)] focus:outline-none py-0.5 disabled:opacity-50"
                  />
                  {isPending ? (
                    <Loader2 className="size-3.5 animate-spin shrink-0 text-[var(--color-ink-subtle)]" />
                  ) : (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault(); // prevent blur from firing first
                        cancelEdit();
                      }}
                      title="Cancel rename"
                      className="shrink-0 text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-colors"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </>
              ) : (
                /* ── normal row ── */
                <>
                  <span className="flex-1 min-w-0 text-sm text-[var(--color-ink)] truncate">
                    {role.name}
                  </span>

                  {/* Saved check flash */}
                  {savedId === role.id && (
                    <Check className="size-3.5 shrink-0 text-[var(--color-brand-600)]" />
                  )}

                  {/* Rename button */}
                  <button
                    type="button"
                    onClick={() => startEdit(role)}
                    disabled={busy}
                    title="Rename role"
                    className="shrink-0 opacity-0 group-hover:opacity-100 text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] disabled:pointer-events-none transition-all"
                  >
                    <Pencil className="size-3.5" />
                  </button>

                  {/* Delete / Confirm button */}
                  <button
                    type="button"
                    onClick={() => handleDelete(role.id)}
                    disabled={busy && confirmingId !== role.id}
                    title={
                      confirmingId === role.id
                        ? "Click again to confirm deletion"
                        : "Delete role"
                    }
                    className={`shrink-0 text-xs font-medium transition-all ${
                      confirmingId === role.id
                        ? "rounded px-1.5 py-0.5 border border-red-200 bg-red-50 text-red-700 dark:bg-red-950/30 dark:border-red-800 dark:text-red-300"
                        : "opacity-0 group-hover:opacity-100 text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)]"
                    }`}
                  >
                    {confirmingId === role.id ? (
                      isPending ? "Deleting…" : "Confirm?"
                    ) : (
                      <Trash2 className="size-3.5" />
                    )}
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Add role form */}
      <form
        ref={addFormRef}
        action={createAction}
        className="flex items-center gap-2"
      >
        <input
          name="name"
          type="text"
          required
          placeholder="New role name…"
          disabled={busy}
          className="flex-1 min-w-0 text-sm rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:outline-none focus:border-[var(--color-brand-500)] focus:ring-2 focus:ring-[var(--color-brand-500)]/15 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex shrink-0 items-center gap-1.5 h-8 px-3 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {createPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Plus className="size-3.5" />
          )}
          {createPending ? "Adding…" : "Add"}
        </button>
      </form>
    </section>
  );
}
