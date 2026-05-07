import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Trash2 } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { ClientForm } from "../../client-form";
import { DeleteClientButton } from "./delete-client-button";

export default async function EditClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const [{ data: client }, { data: owners }] = await Promise.all([
    supabase
      .from("clients")
      .select(
        "id, company_name, contact_name, email, phone, website, address, gstin, status, source, notes, owner_id"
      )
      .eq("id", id)
      .single(),
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("is_active", true)
      .order("full_name"),
  ]);

  if (!client) notFound();

  return (
    <PageEnter className="max-w-3xl">
      <Link
        href={`/admin/clients/${id}`}
        className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] mb-3"
      >
        <ChevronLeft className="size-3.5" /> Back to client
      </Link>
      <h2 className="text-3xl mb-2">Edit {client.company_name}</h2>
      <p className="text-[var(--color-ink-muted)] mb-8">
        Update company information and status.
      </p>

      <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <ClientForm client={client} owners={owners ?? []} />
      </section>

      <section className="mt-8 rounded-lg border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20 p-6">
        <h3 className="text-sm font-medium text-red-700 dark:text-red-300 mb-1 flex items-center gap-2">
          <Trash2 className="size-3.5" />
          Danger zone
        </h3>
        <p className="text-xs text-red-700/80 dark:text-red-300/80 mb-4">
          Deleting a client also removes all contacts, notes, and follow-ups.
        </p>
        <DeleteClientButton clientId={client.id} />
      </section>
    </PageEnter>
  );
}
