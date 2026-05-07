import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { ClientForm } from "../client-form";

export default async function NewClientPage() {
  const supabase = await createSupabaseServerClient();
  const { data: owners } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("is_active", true)
    .order("full_name");

  return (
    <PageEnter className="max-w-3xl">
      <Link
        href="/admin/clients"
        className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] mb-3"
      >
        <ChevronLeft className="size-3.5" /> Clients
      </Link>
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        New client
      </p>
      <h2 className="text-3xl mb-2">Add a client.</h2>
      <p className="text-[var(--color-ink-muted)] mb-8">
        Capture the basics now, fill in details later.
      </p>

      <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <ClientForm owners={owners ?? []} />
      </section>
    </PageEnter>
  );
}
