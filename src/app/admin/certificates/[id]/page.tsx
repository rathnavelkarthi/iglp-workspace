import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Download, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { CERTIFICATE_TYPE_LABEL } from "@/lib/certificates/types";
import { EmailCertificateDialog } from "./email-certificate-dialog";
import { DeleteCertificateButton } from "./delete-certificate-button";

export default async function CertificateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: cert } = await supabase
    .from("certificates")
    .select(
      "*, recipient:profiles!user_id(id, full_name, email), issuer:profiles!issued_by(full_name, email)"
    )
    .eq("id", id)
    .single();

  if (!cert) notFound();

  return (
    <PageEnter className="max-w-3xl">
      <Link
        href="/admin/certificates"
        className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] mb-3"
      >
        <ChevronLeft className="size-3.5" /> Certificates
      </Link>

      <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-2">
            {CERTIFICATE_TYPE_LABEL[cert.type as keyof typeof CERTIFICATE_TYPE_LABEL]}
          </p>
          <h2 className="text-3xl mb-1 font-mono">{cert.number}</h2>
          <p className="text-[var(--color-ink-muted)]">
            Issued to{" "}
            <span className="text-[var(--color-ink)] font-medium">
              {(cert as any).recipient?.full_name ??
                (cert as any).recipient?.email}
            </span>{" "}
            on {format(new Date(cert.issue_date), "d MMM yyyy")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/admin/certificates/${id}/pdf`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] px-3 py-2 text-sm font-medium transition-colors"
          >
            <Download className="size-3.5" />
            PDF
          </a>
          <EmailCertificateDialog
            certificateId={cert.id}
            defaultTo={(cert as any).recipient?.email ?? ""}
            recipientName={
              (cert as any).recipient?.full_name ??
              (cert as any).recipient?.email ??
              ""
            }
            certNumber={cert.number}
            certTypeLabel={
              CERTIFICATE_TYPE_LABEL[
                cert.type as keyof typeof CERTIFICATE_TYPE_LABEL
              ]
            }
          />
        </div>
      </div>

      <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
        <Detail label="Type" value={CERTIFICATE_TYPE_LABEL[cert.type as keyof typeof CERTIFICATE_TYPE_LABEL]} />
        <Detail
          label="Recipient"
          value={
            (cert as any).recipient?.full_name ??
            (cert as any).recipient?.email
          }
        />
        {cert.designation ? (
          <Detail label="Designation" value={cert.designation} />
        ) : null}
        {cert.project_title ? (
          <Detail label="Project" value={cert.project_title} />
        ) : null}
        {cert.start_date && cert.end_date ? (
          <Detail
            label="Period"
            value={`${format(
              new Date(cert.start_date),
              "d MMM yyyy"
            )} → ${format(new Date(cert.end_date), "d MMM yyyy")}`}
          />
        ) : null}
        {cert.performance_remark ? (
          <Detail label="Remark" value={cert.performance_remark} />
        ) : null}
        <Detail
          label="Issued by"
          value={
            (cert as any).issuer?.full_name ??
            (cert as any).issuer?.email ??
            "—"
          }
        />
      </section>

      <section className="mt-8 rounded-lg border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20 p-6">
        <h3 className="text-sm font-medium text-red-700 dark:text-red-300 mb-1 flex items-center gap-2">
          <Trash2 className="size-3.5" />
          Danger zone
        </h3>
        <p className="text-xs text-red-700/80 dark:text-red-300/80 mb-4">
          Deletes this certificate record. The PDF copy you've already sent
          remains in the recipient's inbox.
        </p>
        <DeleteCertificateButton certificateId={id} />
      </section>
    </PageEnter>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <dt className="text-[var(--color-ink-subtle)]">{label}</dt>
      <dd className="text-right max-w-md">{value}</dd>
    </div>
  );
}
