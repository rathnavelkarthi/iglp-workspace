"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { X } from "lucide-react";
import { updateExpense, type ExpenseState } from "@/lib/expenses/actions";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_STATUSES,
  type Expense,
} from "@/lib/expenses/types";

export function EditExpenseForm({
  expense,
  onClose,
}: {
  expense: Expense;
  onClose: () => void;
}) {
  const [state, formAction, isPending] = useActionState<ExpenseState | null, FormData>(
    updateExpense,
    null
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      onClose();
    } else {
      toast.error(state.message);
    }
  }, [state, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-3">
          <h3 className="text-sm font-medium">Edit expense</h3>
          <button
            onClick={onClose}
            className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        <form
          ref={formRef}
          action={formAction}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5"
        >
          <input type="hidden" name="id" value={expense.id} />

          <label>
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Amount</span>
            <input
              name="amount"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={expense.amount}
              className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
            />
          </label>

          <label>
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Currency</span>
            <input
              name="currency"
              defaultValue={expense.currency}
              maxLength={8}
              className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
            />
          </label>

          <label>
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Category</span>
            <select
              name="category"
              defaultValue={expense.category}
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
              defaultValue={expense.expense_date}
              className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
            />
          </label>

          <label className="md:col-span-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Description</span>
            <input
              name="description"
              required
              maxLength={500}
              defaultValue={expense.description}
              className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
            />
          </label>

          <label>
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Project / client</span>
            <input
              name="project_tag"
              maxLength={80}
              defaultValue={expense.project_tag ?? ""}
              className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
            />
          </label>

          <label>
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Status</span>
            <select
              name="status"
              defaultValue={expense.status}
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
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Review note (optional)</span>
            <textarea
              name="review_note"
              rows={2}
              maxLength={500}
              defaultValue={expense.review_note ?? ""}
              placeholder="Reason for approval / rejection / reimbursement"
              className="mt-1.5 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
            />
          </label>

          <div className="md:col-span-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-md border border-[var(--color-border)] text-sm hover:bg-[var(--color-canvas)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="h-10 px-5 rounded-md bg-[var(--color-brand-700)] text-white text-sm font-medium hover:bg-[var(--color-brand-800)] disabled:opacity-50 transition-colors"
            >
              {isPending ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
