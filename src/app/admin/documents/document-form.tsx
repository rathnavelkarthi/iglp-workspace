"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { createDocument, updateDocument } from "@/lib/documents/actions";
import {
  type DocumentItem,
  type DocumentRow,
  type DocumentType,
  DOCUMENT_TYPE_LABEL,
} from "@/lib/documents/types";
import { computeTotals, formatINR } from "@/lib/documents/totals";

type Client = { id: string; company_name: string; email: string | null };

type Props = {
  document?: DocumentRow;
  initialItems?: DocumentItem[];
  clients: Client[];
  defaultType?: DocumentType;
  defaultClientId?: string;
};

export function DocumentForm({
  document,
  initialItems,
  clients,
  defaultType,
  defaultClientId,
}: Props) {
  const isEdit = !!document;
  const action = isEdit
    ? updateDocument.bind(null, document!.id)
    : createDocument;
  const [state, formAction, pending] = useActionState(action, null);

  const [items, setItems] = useState<DocumentItem[]>(
    initialItems && initialItems.length > 0
      ? initialItems
      : [emptyItem(0)]
  );

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);

  const totals = useMemo(() => computeTotals(items), [items]);

  const addItem = () =>
    setItems((prev) => [...prev, emptyItem(prev.length)]);
  const removeItem = (i: number) =>
    setItems((prev) => prev.filter((_, idx) => idx !== i));
  const updateItem = (i: number, patch: Partial<DocumentItem>) =>
    setItems((prev) =>
      prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it))
    );

  return (
    <form action={formAction} className="space-y-6">
      {/* Header fields */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Field label="Type" required>
          <select
            name="type"
            required
            defaultValue={document?.type ?? defaultType ?? "quote"}
            disabled={isEdit}
            className="input"
          >
            {(["budgetary_quote", "quote", "po", "invoice"] as DocumentType[]).map(
              (t) => (
                <option key={t} value={t}>
                  {DOCUMENT_TYPE_LABEL[t]}
                </option>
              )
            )}
          </select>
        </Field>

        <Field label="Client" required className="md:col-span-2">
          <select
            name="client_id"
            required
            defaultValue={document?.client_id ?? defaultClientId ?? ""}
            className="input"
          >
            <option value="" disabled>
              Choose a client…
            </option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company_name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Issue date" required>
          <input
            name="issue_date"
            type="date"
            required
            defaultValue={
              document?.issue_date ?? new Date().toISOString().slice(0, 10)
            }
            className="input"
          />
        </Field>
        <Field label="Valid till / Due date">
          <input
            name="valid_until"
            type="date"
            defaultValue={document?.valid_until ?? ""}
            className="input"
          />
        </Field>
        <Field label="Status">
          <select
            name="status"
            defaultValue={document?.status ?? "draft"}
            className="input"
          >
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
            <option value="paid">Paid</option>
            <option value="void">Void</option>
          </select>
        </Field>
      </div>

      {/* Line items */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
            Line items
          </h3>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)]"
          >
            <Plus className="size-3" />
            Add row
          </button>
        </div>

        <div className="rounded-lg border border-[var(--color-border)] overflow-hidden">
          <div className="grid grid-cols-[1fr_70px_70px_90px_70px_100px_36px] gap-2 px-3 py-2 bg-[var(--color-surface-hover)] text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-muted)]">
            <div>Description</div>
            <div className="text-right">Qty</div>
            <div>Unit</div>
            <div className="text-right">Rate</div>
            <div className="text-right">GST %</div>
            <div className="text-right">Amount</div>
            <div></div>
          </div>
          {items.map((it, i) => (
            <div
              key={i}
              className="grid grid-cols-[1fr_70px_70px_90px_70px_100px_36px] gap-2 px-3 py-2 border-t border-[var(--color-border)] items-start"
            >
              <input
                name="item_description"
                value={it.description}
                onChange={(e) =>
                  updateItem(i, { description: e.target.value })
                }
                placeholder="Item or service"
                className="input"
              />
              <input
                name="item_qty"
                type="number"
                step="0.01"
                value={it.qty}
                onChange={(e) =>
                  updateItem(i, { qty: Number(e.target.value) })
                }
                className="input text-right"
              />
              <input
                name="item_unit"
                value={it.unit ?? ""}
                onChange={(e) => updateItem(i, { unit: e.target.value })}
                placeholder="hr, pc"
                className="input"
              />
              <input
                name="item_unit_price"
                type="number"
                step="0.01"
                value={it.unit_price}
                onChange={(e) =>
                  updateItem(i, { unit_price: Number(e.target.value) })
                }
                className="input text-right"
              />
              <input
                name="item_tax_rate"
                type="number"
                step="0.01"
                value={it.tax_rate}
                onChange={(e) =>
                  updateItem(i, { tax_rate: Number(e.target.value) })
                }
                className="input text-right"
              />
              <div className="text-right text-sm py-2 px-2 font-mono">
                {formatINR(it.qty * it.unit_price)}
              </div>
              <button
                type="button"
                onClick={() => removeItem(i)}
                disabled={items.length === 1}
                className="size-8 inline-flex items-center justify-center rounded text-[var(--color-ink-muted)] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Remove row"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-end">
          <div className="w-72 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)]">Subtotal</span>
              <span>{formatINR(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)]">GST</span>
              <span>{formatINR(totals.tax_total)}</span>
            </div>
            <div className="flex justify-between border-t border-[var(--color-border)] pt-1.5 font-medium text-base">
              <span>Total</span>
              <span>{formatINR(totals.grand_total)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notes & terms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Field label="Notes (visible on document)">
          <textarea
            name="notes"
            rows={4}
            defaultValue={document?.notes ?? ""}
            className="input"
          />
        </Field>
        <Field label="Terms & conditions">
          <textarea
            name="terms"
            rows={4}
            defaultValue={document?.terms ?? ""}
            className="input"
          />
        </Field>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] disabled:opacity-60 px-4 py-2.5 text-white text-sm font-medium transition-colors"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          {isEdit ? "Save changes" : "Create document"}
        </button>
      </div>
    </form>
  );
}

function emptyItem(position: number): DocumentItem {
  return {
    position,
    description: "",
    qty: 1,
    unit: "",
    unit_price: 0,
    tax_rate: 18,
    line_total: 0,
  };
}

function Field({
  label,
  required,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="text-xs font-medium text-[var(--color-ink-muted)] mb-1.5 inline-block">
        {label}
        {required ? <span className="text-red-500"> *</span> : null}
      </span>
      {children}
    </label>
  );
}
