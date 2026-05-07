import Link from "next/link";
import { Plus, Award } from "lucide-react";
import { format } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { CERTIFICATE_TYPE_LABEL } from "@/lib/certificates/types";

export default async function CertificatesPage() {
  const supabase = await createSupabaseServerClient();
  const { data: certs } = await supabase
    .from("certificates")
    .select(
      "id, number, type, issue_date, project_title, recipient:profiles!user_id(id, full_name, email)"
    )
    .order("issue_date", { ascending: false })
    .limit(200);

  return (
    <PageEnter className="max-w-5xl">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
            Certificates
          </p>
          <h2 className="text-3xl mb-2">Internship &amp; completion certificates.</h2>
          <p className="text-[var(--color-ink-muted)]">
            Issue, download, and email certificates to interns and employees.
          </p>
        </div>
        <Link
          href="/admin/certificates/new"
          className="inline-flex items-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] px-4 py-2.5 text-white text-sm font-medium transition-colors"
        >
          <Plus className="size-4" />
          New certificate
        </Link>
      </div>

      {!certs || certs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
          <Award className="size-6 mx-auto mb-3 text-[var(--color-ink-subtle)]" />
          <p className="text-sm text-[var(--color-ink-muted)]">
            No certificates issued yet.
          </p>
        </div>
      ) : (
        <ul className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
          {certs.map((c: any) => (
            <li key={c.id}>
              <Link
                href={`/admin/certificates/${c.id}`}
                className="block px-5 py-4 hover:bg-[var(--color-surface-hover)] transition-colors"
              >
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--color-brand-100)] text-[var(--color-brand-800)] dark:bg-[var(--color-brand-950)]/40 dark:text-[var(--color-brand-300)]">
                        {c.number}
                      </span>
                      <span className="font-medium">
                        {c.recipient?.full_name ?? c.recipient?.email}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--color-ink-muted)] mt-1">
                      {CERTIFICATE_TYPE_LABEL[c.type as keyof typeof CERTIFICATE_TYPE_LABEL]}
                      {c.project_title ? ` · ${c.project_title}` : ""}
                    </div>
                  </div>
                  <div className="text-xs text-[var(--color-ink-subtle)]">
                    {format(new Date(c.issue_date), "d MMM yyyy")}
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
