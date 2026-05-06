"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Paperclip,
  Pencil,
  Trash2,
  Check,
  X as XIcon,
  Banknote,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { ReceiptExtract } from "@/app/app/expenses/receipt-extract";
import {
  deleteExpense,
  setExpenseStatus,
  getReceiptUrl,
} from "@/lib/expenses/actions";
import {
  CATEGORY_LABEL,
  STATUS_LABEL,
  type ExpenseStatus,
  type ExpenseWithUser,
} from "@/lib/expenses/types";
import { format } from "date-fns";
import { EditExpenseForm } from "./edit-form";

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

export function ExpenseTable({ expenses }: { expenses: ExpenseWithUser[] }) {
  const [editing, setEditing] = useState<ExpenseWithUser | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [, startTransition] = useTransition();
  const toggle = (id: string) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const onStatus = (id: string, status: ExpenseStatus) => {
    setPendingId(id);
    startTransition(async () => {
      const res = await setExpenseStatus(id, status);
      setPendingId(null);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    });
  };

  const onDelete = (id: string) => {
    if (!confirm("Delete this expense?")) return;
    setPendingId(id);
    startTransition(async () => {
      const res = await deleteExpense(id);
      setPendingId(null);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    });
  };

  const onOpenReceipt = async (path: string) => {
    const res = await getReceiptUrl(path);
    if (res.url) window.open(res.url, "_blank");
    else toast.error(res.error ?? "Could not open receipt");
  };

  return (
    <>
      <div className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
        <div className="px-4 py-2 grid grid-cols-12 gap-3 text-[10px] font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] bg-[var(--color-canvas)]">
          <div className="col-span-2">Employee</div>
          <div className="col-span-1">Date</div>
          <div className="col-span-2">Amount</div>
          <div className="col-span-2">Category</div>
          <div className="col-span-2">Description</div>
          <div className="col-span-1">Status</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {expenses.map((e) => (
          <div key={e.id} className="px-4 py-3 text-sm">
          <div className="grid grid-cols-12 gap-3 items-center">
            <div className="col-span-2 truncate flex items-start gap-1.5">
              {e.extracted_data ? (
                <button
                  onClick={() => toggle(e.id)}
                  className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] mt-0.5"
                  title="Toggle bill values"
                >
                  {expanded.has(e.id) ? (
                    <ChevronDown className="size-3.5" />
                  ) : (
                    <ChevronRight className="size-3.5" />
                  )}
                </button>
              ) : (
                <span className="w-3.5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate">{e.user?.full_name ?? e.user?.email ?? "—"}</p>
                {e.user?.full_name ? (
                  <p className="text-xs font-mono text-[var(--color-ink-subtle)] truncate">
                    {e.user.email}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="col-span-1 font-mono text-xs">
              {format(new Date(e.expense_date), "MMM d")}
            </div>
            <div className="col-span-2 font-mono">
              {e.currency} {Number(e.amount).toFixed(2)}
            </div>
            <div className="col-span-2 text-[var(--color-ink-muted)]">
              {CATEGORY_LABEL[e.category]}
              {e.project_tag ? (
                <span className="block text-xs font-mono text-[var(--color-ink-subtle)]">
                  {e.project_tag}
                </span>
              ) : null}
            </div>
            <div className="col-span-2 truncate" title={e.description}>
              {e.description}
            </div>
            <div className="col-span-1">
              <span
                className={`inline-block px-2 py-0.5 text-[10px] uppercase tracking-wider font-mono border rounded ${STATUS_TONE[e.status]}`}
              >
                {STATUS_LABEL[e.status]}
              </span>
            </div>
            <div className="col-span-2 flex items-center justify-end gap-1.5">
              {e.receipt_path ? (
                <button
                  onClick={() => onOpenReceipt(e.receipt_path!)}
                  title="View receipt"
                  className="size-8 grid place-items-center rounded-md text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] hover:bg-[var(--color-canvas)] transition-colors"
                >
                  <Paperclip className="size-4" />
                </button>
              ) : null}
              {e.status === "pending" ? (
                <>
                  <button
                    onClick={() => onStatus(e.id, "approved")}
                    disabled={pendingId === e.id}
                    title="Approve"
                    className="size-8 grid place-items-center rounded-md text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors disabled:opacity-50"
                  >
                    <Check className="size-4" />
                  </button>
                  <button
                    onClick={() => onStatus(e.id, "rejected")}
                    disabled={pendingId === e.id}
                    title="Reject"
                    className="size-8 grid place-items-center rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors disabled:opacity-50"
                  >
                    <XIcon className="size-4" />
                  </button>
                </>
              ) : null}
              {e.status === "approved" ? (
                <button
                  onClick={() => onStatus(e.id, "reimbursed")}
                  disabled={pendingId === e.id}
                  title="Mark reimbursed"
                  className="size-8 grid place-items-center rounded-md text-sky-700 hover:bg-sky-50 dark:hover:bg-sky-950/30 transition-colors disabled:opacity-50"
                >
                  <Banknote className="size-4" />
                </button>
              ) : null}
              <button
                onClick={() => setEditing(e)}
                title="Edit"
                className="size-8 grid place-items-center rounded-md text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] hover:bg-[var(--color-canvas)] transition-colors"
              >
                <Pencil className="size-4" />
              </button>
              <button
                onClick={() => onDelete(e.id)}
                disabled={pendingId === e.id}
                title="Delete"
                className="size-8 grid place-items-center rounded-md text-[var(--color-ink-subtle)] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors disabled:opacity-50"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
          {e.extracted_data && expanded.has(e.id) ? (
            <ReceiptExtract data={e.extracted_data} currency={e.currency} />
          ) : null}
          </div>
        ))}
      </div>

      {editing ? (
        <EditExpenseForm expense={editing} onClose={() => setEditing(null)} />
      ) : null}
    </>
  );
}
