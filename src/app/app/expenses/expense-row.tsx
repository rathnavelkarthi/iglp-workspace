"use client";

import { useTransition, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronRight, Paperclip, Trash2 } from "lucide-react";
import { deleteExpense, getReceiptUrl } from "@/lib/expenses/actions";
import {
  CATEGORY_LABEL,
  STATUS_LABEL,
  type Expense,
} from "@/lib/expenses/types";
import { format } from "date-fns";
import { ReceiptExtract } from "./receipt-extract";

const STATUS_TONE: Record<string, string> = {
  pending:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900",
  approved:
    "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900",
  rejected:
    "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-900",
  reimbursed:
    "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/30 dark:text-sky-300 dark:border-sky-900",
};

export function ExpenseRow({
  expense,
  canDelete,
}: {
  expense: Expense;
  canDelete: boolean;
}) {
  const [isPending, start] = useTransition();
  const [opening, setOpening] = useState(false);
  const [showExtract, setShowExtract] = useState(false);
  const hasExtract = !!expense.extracted_data;

  const onDelete = () => {
    if (!confirm("Delete this expense?")) return;
    start(async () => {
      const res = await deleteExpense(expense.id);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    });
  };

  const onOpenReceipt = async () => {
    if (!expense.receipt_path) return;
    setOpening(true);
    const res = await getReceiptUrl(expense.receipt_path);
    setOpening(false);
    if (res.url) window.open(res.url, "_blank");
    else toast.error(res.error ?? "Could not open receipt");
  };

  return (
    <div className="px-4 py-3 text-sm">
      <div className="grid grid-cols-12 gap-3 items-center">
      <div className="col-span-2 font-mono flex items-center gap-1">
        {hasExtract ? (
          <button
            onClick={() => setShowExtract((v) => !v)}
            className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)]"
            title="Toggle bill values"
          >
            {showExtract ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
          </button>
        ) : (
          <span className="w-3.5" />
        )}
        {format(new Date(expense.expense_date), "MMM d, yyyy")}
      </div>
      <div className="col-span-2 font-mono">
        {expense.currency} {Number(expense.amount).toFixed(2)}
      </div>
      <div className="col-span-2 text-[var(--color-ink-muted)]">
        {CATEGORY_LABEL[expense.category]}
      </div>
      <div className="col-span-3 truncate">{expense.description}</div>
      <div className="col-span-1 text-xs font-mono text-[var(--color-ink-subtle)] truncate">
        {expense.project_tag ?? "—"}
      </div>
      <div className="col-span-1">
        <span
          className={`inline-block px-2 py-0.5 text-[10px] uppercase tracking-wider font-mono border rounded ${STATUS_TONE[expense.status]}`}
        >
          {STATUS_LABEL[expense.status]}
        </span>
      </div>
      <div className="col-span-1 flex items-center justify-end gap-2">
        {expense.receipt_path ? (
          <button
            onClick={onOpenReceipt}
            disabled={opening}
            title="View receipt"
            className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-colors"
          >
            <Paperclip className="size-4" />
          </button>
        ) : null}
        {canDelete ? (
          <button
            onClick={onDelete}
            disabled={isPending}
            title="Delete"
            className="text-[var(--color-ink-subtle)] hover:text-rose-600 transition-colors"
          >
            <Trash2 className="size-4" />
          </button>
        ) : null}
      </div>
      </div>
      {hasExtract && showExtract ? (
        <ReceiptExtract
          data={expense.extracted_data}
          currency={expense.currency}
        />
      ) : null}
    </div>
  );
}
