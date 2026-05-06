"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Receipt } from "lucide-react";
import { createExpense, type ExpenseState } from "@/lib/expenses/actions";
import { EXPENSE_CATEGORIES } from "@/lib/expenses/types";

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function SubmitExpenseForm() {
  const [state, formAction, isPending] = useActionState<ExpenseState | null, FormData>(
    createExpense,
    null
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      formRef.current?.reset();
    } else {
      toast.error(state.message);
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      encType="multipart/form-data"
      className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
    >
      <div className="md:col-span-2 flex items-center gap-3">
        <div className="size-9 rounded-md bg-[var(--color-brand-100)] text-[var(--color-brand-800)] grid place-items-center">
          <Receipt className="size-4" />
        </div>
        <div>
          <p className="text-sm text-[var(--color-ink)]">Submit an expense</p>
          <p className="text-xs text-[var(--color-ink-subtle)]">Pending until reviewed by admin.</p>
        </div>
      </div>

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
        <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Project / client (optional)</span>
        <input
          name="project_tag"
          maxLength={80}
          placeholder="e.g. Acme Q2"
          className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 text-sm focus:border-[var(--color-brand-500)] focus:outline-none"
        />
      </label>

      <label>
        <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">Receipt (optional)</span>
        <input
          name="receipt"
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp,image/heic"
          className="mt-1.5 w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-[var(--color-brand-100)] file:px-3 file:py-2 file:text-[var(--color-brand-800)] file:text-xs file:font-medium hover:file:bg-[var(--color-brand-200)]"
        />
      </label>

      <div className="md:col-span-2 flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="h-10 px-5 rounded-md bg-[var(--color-brand-700)] text-white text-sm font-medium hover:bg-[var(--color-brand-800)] disabled:opacity-50 transition-colors"
        >
          {isPending ? "Submitting…" : "Submit expense"}
        </button>
      </div>
    </form>
  );
}
