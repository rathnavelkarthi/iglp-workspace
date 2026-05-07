import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { Plus, Search } from "lucide-react";
import { ClientsFilter } from "./clients-filter";

const STATUS_LABEL: Record<string, string> = {
  lead: "Lead",
  contacted: "Contacted",
  onboarded: "Onboarded",
  converted: "Converted",
  dormant: "Dormant",
};

const STATUS_TONE: Record<string, string> = {
  lead: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  contacted: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  onboarded:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
  converted:
    "bg-[var(--color-brand-100)] text-[var(--color-brand-800)] dark:bg-[var(--color-brand-950)]/50 dark:text-[var(--color-brand-300)]",
  dormant: "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-500",
};

type Search = { q?: string; status?: string };

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("clients")
    .select(
      "id, company_name, contact_name, email, phone, status, source, owner_id, created_at"
    )
    .order("created_at", { ascending: false });

  if (sp.status && sp.status !== "all") {
    query = query.eq("status", sp.status);
  }
  if (sp.q && sp.q.trim().length > 0) {
    const term = `%${sp.q.trim()}%`;
    query = query.or(
      `company_name.ilike.${term},contact_name.ilike.${term},email.ilike.${term}`
    );
  }

  const { data: clients } = await query.limit(200);

  return (
    <PageEnter className="max-w-6xl">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
            Clients
          </p>
          <h2 className="text-3xl mb-2">Client base &amp; pipeline.</h2>
          <p className="text-[var(--color-ink-muted)]">
            Track leads, onboarded clients, and follow-ups in one place.
          </p>
        </div>
        <Link
          href="/admin/clients/new"
          className="inline-flex items-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] px-4 py-2.5 text-white text-sm font-medium transition-colors"
        >
          <Plus className="size-4" />
          New client
        </Link>
      </div>

      <ClientsFilter initialQ={sp.q ?? ""} initialStatus={sp.status ?? "all"} />

      <section className="mt-6">
        {!clients || clients.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
            <Search className="size-6 mx-auto mb-3 text-[var(--color-ink-subtle)]" />
            <p className="text-sm text-[var(--color-ink-muted)]">
              No clients match. Add your first one.
            </p>
          </div>
        ) : (
          <ul className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
            {clients.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/admin/clients/${c.id}`}
                  className="block px-5 py-4 hover:bg-[var(--color-surface-hover)] transition-colors"
                >
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="font-medium truncate">
                          {c.company_name}
                        </h3>
                        <span
                          className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded ${
                            STATUS_TONE[c.status] ?? ""
                          }`}
                        >
                          {STATUS_LABEL[c.status] ?? c.status}
                        </span>
                      </div>
                      <div className="text-sm text-[var(--color-ink-muted)] mt-1 truncate">
                        {c.contact_name ?? "—"}
                        {c.email ? ` · ${c.email}` : ""}
                        {c.phone ? ` · ${c.phone}` : ""}
                      </div>
                    </div>
                    {c.source ? (
                      <span className="text-xs font-mono text-[var(--color-ink-subtle)] uppercase tracking-wider">
                        {c.source}
                      </span>
                    ) : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageEnter>
  );
}
