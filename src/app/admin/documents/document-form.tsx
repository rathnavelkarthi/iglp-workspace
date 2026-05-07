"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Loader2,
  Plus,
  Save,
  Trash2,
  FileText,
  AlignLeft,
  Receipt,
} from "lucide-react";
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

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "paid", label: "Paid" },
  { value: "void", label: "Void" },
];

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
    initialItems && initialItems.length > 0 ? initialItems : [emptyItem(0)],
  );

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);

  const totals = useMemo(() => computeTotals(items), [items]);

  const addItem = () => setItems((prev) => [...prev, emptyItem(prev.length)]);
  const removeItem = (i: number) =>
    setItems((prev) => prev.filter((_, idx) => idx !== i));
  const updateItem = (i: number, patch: Partial<DocumentItem>) =>
    setItems((prev) =>
      prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)),
    );

  return (
    <form action={formAction} className="space-y-8">
      {/* ── Document setup ──────────────────────────────────── */}
      <Section icon={<FileText className="size-4" />} title="Document setup">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Field label="Type" required>
            <select
              name="type"
              required
              defaultValue={document?.type ?? defaultType ?? "quote"}
              disabled={isEdit}
              className="input"
            >
              {(
                ["budgetary_quote", "quote", "po", "invoice"] as DocumentType[]
              ).map((t) => (
                <option key={t} value={t}>
                  {DOCUMENT_TYPE_LABEL[t]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Status">
            <select
              name="status"
              defaultValue={document?.status ?? "draft"}
              className="input"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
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

          <Field label="Valid until / Due date">
            <input
              name="valid_until"
              type="date"
              defaultValue={document?.valid_until ?? ""}
              className="input"
            />
          </Field>
        </div>

        <Field label="Client" required>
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
                {c.email ? ` — ${c.email}` : ""}
              </option>
            ))}
          </select>
        </Field>
      </Section>

      {/* ── Line items ──────────────────────────────────────── */}
      <Section icon={<Receipt className="size-4" />} title="Line items">
        {/* Scrollable table */}
        <div className="rounded-xl border border-[var(--color-border)] overflow-hidden">
          <div className="overflow-x-auto">
            {/* Header row */}
            <div className="min-w-[680px] grid grid-cols-[2fr_72px_64px_108px_72px_108px_40px] gap-px bg-[var(--color-surface-muted)] border-b border-[var(--color-border)]">
              {[
                "Description",
                "Qty",
                "Unit",
                "Rate (₹)",
                "GST %",
                "Amount",
                "",
              ].map((h, i) => (
                <div
                  key={i}
                  className={`px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-subtle)] bg-[var(--color-surface-muted)] ${
                    i > 0 && i < 6 ? "text-right" : ""
                  }`}
                >
                  {h}
                </div>
              ))}
            </div>

            {/* Item rows */}
            <div className="min-w-[680px] divide-y divide-[var(--color-border)]">
              {items.map((it, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[2fr_72px_64px_108px_72px_108px_40px] gap-px bg-[var(--color-border)] items-center"
                >
                  {/* Description */}
                  <input
                    name="item_description"
                    value={it.description}
                    onChange={(e) =>
                      updateItem(i, { description: e.target.value })
                    }
                    placeholder="Item or service description"
                    className="input rounded-none border-0 border-r border-[var(--color-border)] focus:ring-inset focus:z-10 px-3 py-2.5 bg-[var(--color-surface)]"
                  />
                  {/* Qty */}
                  <input
                    name="item_qty"
                    type="number"
                    step="0.01"
                    min="0"
                    value={it.qty}
                    onChange={(e) =>
                      updateItem(i, { qty: Number(e.target.value) })
                    }
                    className="input rounded-none border-0 border-r border-[var(--color-border)] focus:ring-inset focus:z-10 px-2 py-2.5 text-right bg-[var(--color-surface)]"
                  />
                  {/* Unit */}
                  <input
                    name="item_unit"
                    value={it.unit ?? ""}
                    onChange={(e) => updateItem(i, { unit: e.target.value })}
                    placeholder="hr"
                    className="input rounded-none border-0 border-r border-[var(--color-border)] focus:ring-inset focus:z-10 px-2 py-2.5 bg-[var(--color-surface)]"
                  />
                  {/* Rate */}
                  <input
                    name="item_unit_price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={it.unit_price}
                    onChange={(e) =>
                      updateItem(i, { unit_price: Number(e.target.value) })
                    }
                    className="input rounded-none border-0 border-r border-[var(--color-border)] focus:ring-inset focus:z-10 px-2 py-2.5 text-right font-mono bg-[var(--color-surface)]"
                  />
                  {/* GST */}
                  <input
                    name="item_tax_rate"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={it.tax_rate}
                    onChange={(e) =>
                      updateItem(i, { tax_rate: Number(e.target.value) })
                    }
                    className="input rounded-none border-0 border-r border-[var(--color-border)] focus:ring-inset focus:z-10 px-2 py-2.5 text-right bg-[var(--color-surface)]"
                  />
                  {/* Line total */}
                  <div className="px-3 py-2.5 text-right text-sm font-mono text-[var(--color-ink)] bg-[var(--color-surface)] border-r border-[var(--color-border)]">
                    {formatINR(it.qty * it.unit_price)}
                  </div>
                  {/* Delete */}
                  <div className="flex items-center justify-center bg-[var(--color-surface)] py-2">
                    <button
                      type="button"
                      onClick={() => removeItem(i)}
                      disabled={items.length === 1}
                      className="size-7 inline-flex items-center justify-center rounded-md text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      aria-label="Remove row"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer: add row + totals */}
          <div className="flex items-start justify-between gap-4 px-3 py-3 bg-[var(--color-surface-muted)] border-t border-[var(--color-border)]">
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-muted)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
            >
              <Plus className="size-3.5" />
              Add row
            </button>

            {/* Totals */}
            <div className="w-64 space-y-1.5 text-sm">
              <div className="flex justify-between text-[var(--color-ink-muted)]">
                <span>Subtotal</span>
                <span className="font-mono">{formatINR(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[var(--color-ink-muted)]">
                <span>GST</span>
                <span className="font-mono">{formatINR(totals.tax_total)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--color-border-strong)] pt-1.5 font-semibold text-base text-[var(--color-ink)]">
                <span>Total</span>
                <span className="font-mono">
                  {formatINR(totals.grand_total)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* ── Notes & terms ────────────────────────────────────── */}
      <Section icon={<AlignLeft className="size-4" />} title="Notes & terms">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Notes (visible on document)">
            <textarea
              name="notes"
              rows={4}
              defaultValue={document?.notes ?? ""}
              placeholder="e.g. Payment due within 30 days."
              className="input"
            />
          </Field>
          <Field label="Terms & conditions">
            <textarea
              name="terms"
              rows={4}
              defaultValue={document?.terms ?? ""}
              placeholder="e.g. All prices are exclusive of applicable taxes unless stated."
              className="input"
            />
          </Field>
        </div>
      </Section>

      {/* ── Submit ──────────────────────────────────────────── */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--color-border)]">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] active:bg-[var(--color-brand-800)] disabled:opacity-60 px-5 py-2.5 text-white text-sm font-medium transition-colors shadow-sm"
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

/* ── Helpers ────────────────────────────────────────────────── */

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

/* ── Shared sub-components ──────────────────────────────────── */

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-[var(--color-brand-600)]">{icon}</span>
        <span className="text-sm font-semibold text-[var(--color-ink)]">
          {title}
        </span>
        <div className="flex-1 h-px bg-[var(--color-border)]" />
      </div>
      {children}
    </div>
  );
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
        {required && (
          <span className="text-[var(--color-danger)] ml-0.5">*</span>
        )}
      </span>
      {children}
    </label>
  );
}
