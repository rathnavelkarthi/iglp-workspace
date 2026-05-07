import { createSupabaseServerClient } from "@/lib/supabase/server";
import { InviteForm } from "./invite-form";
import { MemberRow } from "./member-row";
import { PageEnter } from "@/components/motion";

export default async function TeamPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user: viewer },
  } = await supabase.auth.getUser();
  const { data: members } = await supabase
    .from("profiles")
    .select(
      "id, email, full_name, role, department, last_sign_in_at, invited_at, is_active"
    )
    .order("created_at", { ascending: false });

  return (
    <PageEnter className="max-w-5xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Team
      </p>
      <h2 className="text-3xl mb-2">Invite and manage teammates.</h2>
      <p className="text-[var(--color-ink-muted)]">
        New members receive an invite email. They&apos;ll set a password on
        first sign-in and use it going forward.
      </p>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-8">
        {/* Invite */}
        <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
          <h3 className="text-lg mb-1">Invite a teammate</h3>
          <p className="text-sm text-[var(--color-ink-muted)] mb-5">
            They&apos;ll receive an invite email to set up their password.
          </p>
          <InviteForm />
        </section>

        {/* List */}
        <section>
          <h3 className="text-lg mb-4">
            Members{" "}
            <span className="text-[var(--color-ink-subtle)] text-sm font-mono">
              ({members?.length ?? 0})
            </span>
          </h3>

          {!members || members.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)] text-sm text-[var(--color-ink-muted)]">
              No teammates yet. Send your first invite.
            </div>
          ) : (
            <ul className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
              {members.map((m) => (
                <MemberRow key={m.id} member={m} viewerId={viewer?.id ?? null} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </PageEnter>
  );
}
