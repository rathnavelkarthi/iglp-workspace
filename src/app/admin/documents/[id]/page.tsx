import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Download, Mail, Pencil } from "lucide-react";
import { format } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import {
  DOCUMENT_STATUS_LABEL,
  DOCUMENT_TYPE_LABEL,
  type DocumentType,
  type DocumentStatus,
} from "@/lib/documents/types";
import { formatINR } from "@/lib/documents/totals";
import { DocumentActions } from "./document-actions";
import { EmailDialog } from "./email-dialog";

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const [{ data: doc }, { data: items }] = await Promise.all([
    supabase
      .from("documents")
      .select(
        "*, client:clients(id, company_name, contact_name, email, phone, address, gstin)"
      )
      .eq("id", id)
      .single(),
    supabase
      .from("document_items")
      .select("*")
      .eq("document_id", id)
      .order("position"),
  ]);

  if (!doc) notFound();

  const { data: emails } = await supabase
    .from("document_emails")
    .select("id, to_email, subject, sent_at, error")
    .eq("document_id", id)
    .order("sent_at", { ascending: false })
    .limit(20);

  return (
    <PageEnter className="max-w-5xl">
      <Link
        href="/admin/documents"
        className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] mb-3"
      >
        <ChevronLeft className="size-3.5" /> Documents
      </Link>

      <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-2">
            {DOCUMENT_TYPE_LABEL[doc.type as DocumentType]}
          </p>
          <h2 className="text-3xl mb-1 font-mono">{doc.number}</h2>
          <p className="text-[var(--color-ink-muted)]">
            <Link
              href={`/admin/clients/${doc.client.id}`}
              className="underline decoration-dotted hover:text-[var(--color-ink)]"
            >
              {doc.client.company_name}
            </Link>
            {" · "}
            {format(new Date(doc.issue_date), "d MMM yyyy")}
            {" · "}
            <span>{DOCUMENT_STATUS_LABEL[doc.status as DocumentStatus]}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/admin/documents/${id}/pdf`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] px-3 py-2 text-sm font-medium transition-colors"
          >
            <Download className="size-3.5" />
            PDF
          </a>
          <EmailDialog
            documentId={doc.id}
            defaultTo={doc.client.email ?? ""}
            defaultSubject={`${
              DOCUMENT_TYPE_LABEL[doc.type as DocumentType]
            } ${doc.number} from INTERNNATIONAL GARUDAS`}
            defaultBody={`Hi ${doc.client.contact_name ?? "there"},\n\nPlease find attached ${
              DOCUMENT_TYPE_LABEL[doc.type as DocumentType]
            } ${doc.number}.\n\nLet us know if you have any questions.\n\nThanks,\nINTERNNATIONAL GARUDAS`}
          />
          <Link
            href={`/admin/documents/${id}/edit`}
            className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] px-3 py-2 text-sm font-medium transition-colors"
          >
            <Pencil className="size-3.5" />
            Edit
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
        <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[10px] font-mono uppercase tracking-wider text-[var(--color-ink-muted)] border-b border-[var(--color-border)]">
                <th className="text-left py-2">Description</th>
                <th className="text-right py-2 w-16">Qty</th>
                <th className="text-right py-2 w-24">Rate</th>
                <th className="text-right py-2 w-16">GST</th>
                <th className="text-right py-2 w-28">Amount</th>
              </tr>
            </thead>
            <tbody>
              {(items ?? []).map((it: any) => (
                <tr
                  key={it.id}
                  className="border-b border-[var(--color-border)] last:border-b-0"
                >
                  <td className="py-3">
                    {it.description}
                    {it.unit ? (
                      <span className="text-[var(--color-ink-subtle)]">
                        {" "}
                        ({it.unit})
                      </span>
                    ) : null}
                  </td>
                  <td className="text-right py-3">{it.qty}</td>
                  <td className="text-right py-3 font-mono">
                    {formatINR(it.unit_price)}
                  </td>
                  <td className="text-right py-3">{it.tax_rate}%</td>
                  <td className="text-right py-3 font-mono">
                    {formatINR(it.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-6 flex justify-end">
            <div className="w-64 space-y-1.5 text-sm">
              <Row label="Subtotal" value={formatINR(doc.subtotal)} />
              <Row label="GST" value={formatINR(doc.tax_total)} />
              <div className="flex justify-between border-t border-[var(--color-border)] pt-2 font-semibold text-base">
                <span>Total</span>
                <span className="font-mono">{formatINR(doc.grand_total)}</span>
              </div>
            </div>
          </div>

          {doc.notes ? (
            <div className="mt-6 pt-6 border-t border-[var(--color-border)]">
              <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-2">
                Notes
              </h4>
              <p className="text-sm whitespace-pre-wrap">{doc.notes}</p>
            </div>
          ) : null}

          {doc.terms ? (
            <div className="mt-6 pt-6 border-t border-[var(--color-border)]">
              <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-2">
                Terms &amp; conditions
              </h4>
              <p className="text-sm whitespace-pre-wrap text-[var(--color-ink-muted)]">
                {doc.terms}
              </p>
            </div>
          ) : null}
        </section>

        <aside className="space-y-6">
          <DocumentActions id={doc.id} type={doc.type} status={doc.status} />

          {emails && emails.length > 0 ? (
            <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
              <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-3">
                Email log
              </h3>
              <ul className="space-y-3 text-xs">
                {emails.map((e: any) => (
                  <li key={e.id} className="flex items-start gap-2">
                    <Mail className="size-3 mt-0.5 text-[var(--color-ink-subtle)]" />
                    <div className="min-w-0">
                      <div className="truncate">{e.to_email}</div>
                      <div className="text-[var(--color-ink-subtle)]">
                        {format(new Date(e.sent_at), "d MMM, h:mm a")}
                        {e.error ? (
                          <span className="text-red-600"> · failed</span>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
    </PageEnter>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-[var(--color-ink-muted)]">{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}
