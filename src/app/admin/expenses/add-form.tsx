"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { adminCreateExpense, type ExpenseState } from "@/lib/expenses/actions";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_STATUSES,
} from "@/lib/expenses/types";

type Member = {
  id: string;
  full_name: string | null;
  email: string;
};

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function AddExpenseButton({ members }: { members: Member[] }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [state, formAction, isPending] = useActionState<ExpenseState | null, FormData>(
    adminCreateExpense,
    null
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      formRef.current?.reset();
      setOpen(false);
    } else {
      toast.error(state.message);
    }
  }, [state]);

  const modal = open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-3 sticky top-0 bg-[var(--color-surface)]">
              <h3 className="text-sm font-medium">Add expense</h3>
              <button
                onClick={() => setOpen(false)}
                className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            <form
              ref={formRef}
              action={formAction}
              encType="multipart/form-data"
              className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5"
            >
              <label className="md:col-span-2">
                <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Employee</span>
                <select
                  name="user_id"
                  required
                  className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                >
                  <option value="">Pick an employee…</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name ?? m.email} {m.full_name ? `· ${m.email}` : ""}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Amount</span>
                <input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="0.00"
                  className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                />
              </label>

              <label>
                <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Currency</span>
                <input
                  name="currency"
                  defaultValue="INR"
                  maxLength={8}
                  className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                />
              </label>

              <label>
                <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Category</span>
                <select
                  name="category"
                  defaultValue="other"
                  className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Date</span>
                <input
                  name="expense_date"
                  type="date"
                  required
                  defaultValue={todayISO()}
                  className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                />
              </label>

              <label className="md:col-span-2">
                <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Description</span>
                <input
                  name="description"
                  required
                  maxLength={500}
                  placeholder="What is this expense for?"
                  className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                />
              </label>

              <label>
                <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Project / client</span>
                <input
                  name="project_tag"
                  maxLength={80}
                  placeholder="e.g. Acme Q2"
                  className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                />
              </label>

              <label>
                <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Status</span>
                <select
                  name="status"
                  defaultValue="pending"
                  className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
                >
                  {EXPENSE_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="md:col-span-2">
                <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Receipt (optional)</span>
                <input
                  name="receipt"
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp,image/heic"
                  className="mt-1.5 w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-[var(--color-brand-100)] file:px-3 file:py-2 file:text-[var(--color-brand-800)] file:text-xs file:font-medium hover:file:bg-[var(--color-brand-200)]"
                />
              </label>

              <div className="md:col-span-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="h-10 px-4 rounded-md border border-[var(--color-border)] text-sm hover:bg-[var(--color-canvas)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="h-10 px-5 rounded-md bg-[var(--color-brand-700)] text-white text-sm font-medium hover:bg-[var(--color-brand-800)] disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Adding…" : "Add expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
  ) : null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-[var(--color-brand-700)] text-white text-sm font-medium hover:bg-[var(--color-brand-800)] transition-colors"
      >
        <Plus className="size-4" />
        Add expense
      </button>
      {mounted && modal ? createPortal(modal, document.body) : null}
    </>
  );
}
