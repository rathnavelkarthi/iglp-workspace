import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Trash2 } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { DocumentForm } from "../../document-form";
import { DeleteDocumentButton } from "./delete-document-button";

export default async function EditDocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const [{ data: doc }, { data: items }, { data: clients }] = await Promise.all([
    supabase.from("documents").select("*").eq("id", id).single(),
    supabase
      .from("document_items")
      .select("*")
      .eq("document_id", id)
      .order("position"),
    supabase
      .from("clients")
      .select("id, company_name, email")
      .order("company_name"),
  ]);

  if (!doc) notFound();

  return (
    <PageEnter className="max-w-5xl">
      <Link
        href={`/admin/documents/${id}`}
        className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] mb-3"
      >
        <ChevronLeft className="size-3.5" /> Back to document
      </Link>
      <h2 className="text-3xl mb-8 font-mono">{doc.number}</h2>

      <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <DocumentForm
          document={doc as any}
          initialItems={(items ?? []) as any}
          clients={clients ?? []}
        />
      </section>

      <section className="mt-8 rounded-lg border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20 p-6">
        <h3 className="text-sm font-medium text-red-700 dark:text-red-300 mb-1 flex items-center gap-2">
          <Trash2 className="size-3.5" />
          Danger zone
        </h3>
        <p className="text-xs text-red-700/80 dark:text-red-300/80 mb-4">
          Permanently deletes the document and all its line items.
        </p>
        <DeleteDocumentButton documentId={id} />
      </section>
    </PageEnter>
  );
}
