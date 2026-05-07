import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Pencil } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageEnter } from "@/components/motion";
import { NoteComposer } from "./note-composer";
import { ContactComposer, ContactRow } from "./contact-section";
import { FollowupComposer, FollowupRow } from "./followup-section";

const STATUS_LABEL: Record<string, string> = {
  lead: "Lead",
  contacted: "Contacted",
  onboarded: "Onboarded",
  converted: "Converted",
  dormant: "Dormant",
};

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: client } = await supabase
    .from("clients")
    .select(
      "id, company_name, contact_name, email, phone, website, address, gstin, status, source, notes, owner_id, created_at"
    )
    .eq("id", id)
    .single();

  if (!client) notFound();

  const [{ data: contacts }, { data: notes }, { data: followups }, { data: owners }] =
    await Promise.all([
      supabase
        .from("client_contacts")
        .select("id, name, role, email, phone, is_primary")
        .eq("client_id", id)
        .order("is_primary", { ascending: false })
        .order("created_at"),
      supabase
        .from("client_notes")
        .select("id, body, created_at, author:profiles!author_id(full_name, email)")
        .eq("client_id", id)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("client_followups")
        .select(
          "id, title, body, due_at, status, assigned_to, completed_at, assignee:profiles!assigned_to(full_name, email)"
        )
        .eq("client_id", id)
        .order("due_at"),
      supabase
        .from("profiles")
        .select("id, full_name, email")
        .eq("is_active", true)
        .order("full_name"),
    ]);

  const owner = (owners ?? []).find((o) => o.id === client.owner_id);

  return (
    <PageEnter className="max-w-5xl">
      <Link
        href="/admin/clients"
        className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] mb-3"
      >
        <ChevronLeft className="size-3.5" /> Clients
      </Link>

      <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-2">
            {STATUS_LABEL[client.status] ?? client.status}
          </p>
          <h2 className="text-3xl mb-1">{client.company_name}</h2>
          <p className="text-[var(--color-ink-muted)]">
            {client.contact_name ?? "—"}
            {client.email ? ` · ${client.email}` : ""}
            {client.phone ? ` · ${client.phone}` : ""}
          </p>
        </div>
        <Link
          href={`/admin/clients/${client.id}/edit`}
          className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] px-4 py-2 text-sm font-medium transition-colors"
        >
          <Pencil className="size-3.5" />
          Edit
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
        <div className="space-y-8 min-w-0">
          {/* Follow-ups */}
          <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <h3 className="text-sm font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-4">
              Follow-ups
            </h3>
            <FollowupComposer clientId={client.id} owners={owners ?? []} />
            <div className="mt-5 divide-y divide-[var(--color-border)]">
              {(followups ?? []).length === 0 ? (
                <p className="text-sm text-[var(--color-ink-subtle)]">
                  No follow-ups scheduled.
                </p>
              ) : (
                followups!.map((f) => (
                  <FollowupRow key={f.id} clientId={client.id} followup={f as any} />
                ))
              )}
            </div>
          </section>

          {/* Contacts */}
          <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <h3 className="text-sm font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-4">
              Additional contacts
            </h3>
            <ContactComposer clientId={client.id} />
            <ul className="mt-5 divide-y divide-[var(--color-border)]">
              {(contacts ?? []).length === 0 ? (
                <p className="text-sm text-[var(--color-ink-subtle)]">
                  No additional contacts.
                </p>
              ) : (
                contacts!.map((c) => (
                  <ContactRow key={c.id} clientId={client.id} contact={c} />
                ))
              )}
            </ul>
          </section>

          {/* Notes timeline */}
          <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <h3 className="text-sm font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-4">
              Notes
            </h3>
            <NoteComposer clientId={client.id} />
            <div className="mt-5 space-y-4">
              {(notes ?? []).length === 0 ? (
                <p className="text-sm text-[var(--color-ink-subtle)]">
                  No notes yet.
                </p>
              ) : (
                notes!.map((n: any) => (
                  <article
                    key={n.id}
                    className="border-l-2 border-[var(--color-brand-200)] pl-4 py-1"
                  >
                    <div className="text-xs text-[var(--color-ink-muted)] mb-1 flex items-center gap-2">
                      <span className="font-medium">
                        {n.author?.full_name ?? n.author?.email ?? "Unknown"}
                      </span>
                      <span>
                        ·{" "}
                        {formatDistanceToNow(new Date(n.created_at), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{n.body}</p>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <DetailBlock title="Company">
            {client.website ? (
              <DetailRow label="Website">
                <a
                  href={client.website}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-dotted"
                >
                  {client.website.replace(/^https?:\/\//, "")}
                </a>
              </DetailRow>
            ) : null}
            <DetailRow label="GSTIN">{client.gstin ?? "—"}</DetailRow>
            <DetailRow label="Source">{client.source ?? "—"}</DetailRow>
            <DetailRow label="Owner">
              {owner?.full_name ?? owner?.email ?? "Unassigned"}
            </DetailRow>
            <DetailRow label="Added">
              {format(new Date(client.created_at), "d MMM yyyy")}
            </DetailRow>
          </DetailBlock>

          {client.address ? (
            <DetailBlock title="Address">
              <p className="text-sm whitespace-pre-wrap">{client.address}</p>
            </DetailBlock>
          ) : null}

          {client.notes ? (
            <DetailBlock title="Internal notes">
              <p className="text-sm whitespace-pre-wrap text-[var(--color-ink-muted)]">
                {client.notes}
              </p>
            </DetailBlock>
          ) : null}
        </aside>
      </div>
    </PageEnter>
  );
}

function DetailBlock({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-3">
        {title}
      </h3>
      <dl className="space-y-2">{children}</dl>
    </section>
  );
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <dt className="text-[var(--color-ink-subtle)]">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}
