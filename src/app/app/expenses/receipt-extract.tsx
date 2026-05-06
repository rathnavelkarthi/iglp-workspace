import type { ReceiptExtractionData } from "@/lib/expenses/types";
import { Sparkles } from "lucide-react";

export function ReceiptExtract({
  data,
  currency,
}: {
  data: ReceiptExtractionData | null;
  currency: string;
}) {
  if (!data) return null;
  const items = (data.line_items ?? []).slice(0, 6);
  const fmt = (n: number | null | undefined) =>
    typeof n === "number"
      ? `${data.currency || currency} ${n.toFixed(2)}`
      : "—";

  const hasAny =
    data.merchant ||
    data.total != null ||
    data.date ||
    data.tax != null ||
    data.payment_method ||
    items.length > 0 ||
    data.notes;

  if (!hasAny) return null;

  return (
    <div className="mt-3 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 text-xs">
      <div className="flex items-center gap-1.5 mb-2 text-[var(--color-brand-700)] font-mono uppercase tracking-wider text-[10px]">
        <Sparkles className="size-3" />
        Bill values (auto-read)
      </div>
      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 text-[var(--color-ink)]">
        {data.merchant ? (
          <Field label="Merchant" value={data.merchant} />
        ) : null}
        {data.total != null ? (
          <Field label="Total" value={fmt(data.total)} mono />
        ) : null}
        {data.tax != null ? <Field label="Tax" value={fmt(data.tax)} mono /> : null}
        {data.date ? <Field label="Date" value={data.date} mono /> : null}
        {data.payment_method ? (
          <Field label="Paid via" value={data.payment_method} />
        ) : null}
        {data.currency ? (
          <Field label="Currency" value={data.currency} mono />
        ) : null}
      </dl>
      {items.length > 0 ? (
        <div className="mt-2 pt-2 border-t border-[var(--color-border)]">
          <p className="text-[10px] uppercase tracking-wider font-mono text-[var(--color-ink-subtle)] mb-1">
            Line items
          </p>
          <ul className="space-y-0.5">
            {items.map((it, i) => (
              <li key={i} className="flex justify-between gap-2">
                <span className="truncate text-[var(--color-ink)]">
                  {it.description}
                </span>
                <span className="font-mono text-[var(--color-ink-muted)] shrink-0">
                  {it.amount != null ? fmt(it.amount) : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {data.notes ? (
        <p className="mt-2 pt-2 border-t border-[var(--color-border)] text-[var(--color-ink-muted)] italic">
          {data.notes}
        </p>
      ) : null}
    </div>
  );
}

function Field({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] uppercase tracking-wider font-mono text-[var(--color-ink-subtle)]">
        {label}
      </dt>
      <dd
        className={`truncate ${mono ? "font-mono" : ""} text-[var(--color-ink)]`}
      >
        {value}
      </dd>
    </div>
  );
}
