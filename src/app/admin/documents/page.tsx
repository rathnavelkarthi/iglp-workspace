import Link from "next/link";
import { Plus, FileText } from "lucide-react";
import { format } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import {
  DOCUMENT_STATUS_LABEL,
  DOCUMENT_TYPE_SHORT,
  type DocumentType,
  type DocumentStatus,
} from "@/lib/documents/types";
import { formatINR } from "@/lib/documents/totals";

const TYPE_TONE: Record<DocumentType, string> = {
  budgetary_quote:
    "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  quote:
    "bg-sky-100 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
  po:
    "bg-violet-100 text-violet-800 dark:bg-violet-950/40 dark:text-violet-300",
  invoice:
    "bg-[var(--color-brand-100)] text-[var(--color-brand-800)] dark:bg-[var(--color-brand-950)]/40 dark:text-[var(--color-brand-300)]",
};

const STATUS_TONE: Record<DocumentStatus, string> = {
  draft: "text-zinc-500",
  sent: "text-sky-600 dark:text-sky-400",
  accepted: "text-emerald-600 dark:text-emerald-400",
  rejected: "text-red-600 dark:text-red-400",
  paid: "text-emerald-700 dark:text-emerald-300",
  void: "text-zinc-400 line-through",
};

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("documents")
    .select(
      "id, type, number, status, issue_date, grand_total, client:clients(id, company_name)"
    )
    .order("issue_date", { ascending: false })
    .limit(200);

  if (sp.type && sp.type !== "all") query = query.eq("type", sp.type);
  if (sp.status && sp.status !== "all") query = query.eq("status", sp.status);

  const { data: docs } = await query;

  return (
    <PageEnter className="max-w-6xl">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
            Documents
          </p>
          <h2 className="text-3xl mb-2">
            Quotations, POs &amp; invoices.
          </h2>
          <p className="text-[var(--color-ink-muted)]">
            Generate, send, and track all client-facing documents.
          </p>
        </div>
        <Link
          href="/admin/documents/new"
          className="inline-flex items-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] px-4 py-2.5 text-white text-sm font-medium transition-colors"
        >
          <Plus className="size-4" />
          New document
        </Link>
      </div>

      <div className="flex items-center gap-2 flex-wrap mb-6">
        <TypeChip current={sp.type} value="all" label="All" />
        <TypeChip current={sp.type} value="budgetary_quote" label="Budgetary" />
        <TypeChip current={sp.type} value="quote" label="Quotes" />
        <TypeChip current={sp.type} value="po" label="POs" />
        <TypeChip current={sp.type} value="invoice" label="Invoices" />
      </div>

      {!docs || docs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
          <FileText className="size-6 mx-auto mb-3 text-[var(--color-ink-subtle)]" />
          <p className="text-sm text-[var(--color-ink-muted)]">
            No documents yet. Create your first one.
          </p>
        </div>
      ) : (
        <ul className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
          {docs.map((d: any) => (
            <li key={d.id}>
              <Link
                href={`/admin/documents/${d.id}`}
                className="block px-5 py-4 hover:bg-[var(--color-surface-hover)] transition-colors"
              >
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span
                        className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded ${
                          TYPE_TONE[d.type as DocumentType]
                        }`}
                      >
                        {DOCUMENT_TYPE_SHORT[d.type as DocumentType]}
                      </span>
                      <span className="font-mono text-sm">{d.number}</span>
                      <span className="font-medium truncate">
                        {d.client?.company_name ?? "—"}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--color-ink-muted)] mt-1">
                      {format(new Date(d.issue_date), "d MMM yyyy")} ·{" "}
                      <span
                        className={STATUS_TONE[d.status as DocumentStatus]}
                      >
                        {DOCUMENT_STATUS_LABEL[d.status as DocumentStatus]}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{formatINR(d.grand_total)}</div>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageEnter>
  );
}

function TypeChip({
  current,
  value,
  label,
}: {
  current: string | undefined;
  value: string;
  label: string;
}) {
  const isActive = (current ?? "all") === value;
  const params = new URLSearchParams();
  if (value !== "all") params.set("type", value);
  return (
    <Link
      href={`/admin/documents${params.toString() ? "?" + params : ""}`}
      className={`text-xs px-3 py-1.5 rounded-md transition-colors ${
        isActive
          ? "bg-[var(--color-brand-600)] text-white"
          : "text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)]"
      }`}
    >
      {label}
    </Link>
  );
}
