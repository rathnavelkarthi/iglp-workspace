import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { DocumentForm } from "../document-form";
import type { DocumentType } from "@/lib/documents/types";

export default async function NewDocumentPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; client?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: clients } = await supabase
    .from("clients")
    .select("id, company_name, email")
    .order("company_name");

  const validTypes: DocumentType[] = [
    "budgetary_quote",
    "quote",
    "po",
    "invoice",
  ];
  const defaultType = validTypes.includes(sp.type as DocumentType)
    ? (sp.type as DocumentType)
    : "quote";

  return (
    <PageEnter className="max-w-5xl">
      <Link
        href="/admin/documents"
        className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] mb-3"
      >
        <ChevronLeft className="size-3.5" /> Documents
      </Link>
      <h2 className="text-3xl mb-2">New document.</h2>
      <p className="text-[var(--color-ink-muted)] mb-8">
        Generate a budgetary quote, formal quote, purchase order, or invoice.
      </p>

      <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <DocumentForm
          clients={clients ?? []}
          defaultType={defaultType}
          defaultClientId={sp.client}
        />
      </section>
    </PageEnter>
  );
}
