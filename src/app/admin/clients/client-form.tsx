"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Save, Building2, UserRound, Hash, Users } from "lucide-react";
import { createClient, updateClient } from "@/lib/clients/actions";

const STATUSES = [
  {
    value: "lead",
    label: "Lead",
    dot: "bg-sky-400",
    pill: "bg-sky-50 text-sky-700 border-sky-200 ring-sky-400",
  },
  {
    value: "contacted",
    label: "Contacted",
    dot: "bg-amber-400",
    pill: "bg-amber-50 text-amber-700 border-amber-200 ring-amber-400",
  },
  {
    value: "onboarded",
    label: "Onboarded",
    dot: "bg-violet-400",
    pill: "bg-violet-50 text-violet-700 border-violet-200 ring-violet-400",
  },
  {
    value: "converted",
    label: "Converted",
    dot: "bg-emerald-400",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-400",
  },
  {
    value: "dormant",
    label: "Dormant",
    dot: "bg-zinc-400",
    pill: "bg-zinc-100 text-zinc-600 border-zinc-200 ring-zinc-400",
  },
];

type ClientRow = {
  id: string;
  company_name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  gstin: string | null;
  status: string;
  source: string | null;
  notes: string | null;
  owner_id: string | null;
};

type Owner = { id: string; full_name: string | null; email: string };

export function ClientForm({
  client,
  owners,
}: {
  client?: ClientRow;
  owners: Owner[];
}) {
  const isEdit = !!client;
  const action = isEdit ? updateClient.bind(null, client!.id) : createClient;
  const [state, formAction, pending] = useActionState(action, null);
  const [status, setStatus] = useState(client?.status ?? "lead");

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);

  return (
    <form action={formAction} className="space-y-8">
      {/* ── Company ─────────────────────────────────────────── */}
      <Section icon={<Building2 className="size-4" />} title="Company">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Company name" required className="sm:col-span-2">
            <input
              name="company_name"
              type="text"
              required
              defaultValue={client?.company_name ?? ""}
              placeholder="Acme Corp Pvt Ltd"
              className="input"
            />
          </Field>

          <div className="sm:col-span-2">
            <input type="hidden" name="status" value={status} />
            <p className="text-xs font-medium text-[var(--color-ink-muted)] mb-2">
              Status
            </p>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => {
                const active = status === s.value;
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setStatus(s.value)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      active
                        ? `${s.pill} ring-2 ring-offset-1`
                        : "bg-[var(--color-surface-muted)] text-[var(--color-ink-subtle)] border-[var(--color-border)] hover:border-[var(--color-border-strong)]"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${active ? s.dot : "bg-[var(--color-ink-subtle)]"}`}
                    />
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Field label="Lead source">
            <input
              name="source"
              type="text"
              defaultValue={client?.source ?? ""}
              placeholder="e.g. Referral, LinkedIn, Cold call"
              className="input"
            />
          </Field>
        </div>
      </Section>

      {/* ── Contact person ──────────────────────────────────── */}
      <Section icon={<UserRound className="size-4" />} title="Contact person">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full name">
            <input
              name="contact_name"
              type="text"
              defaultValue={client?.contact_name ?? ""}
              placeholder="Anita Rao"
              className="input"
            />
          </Field>
          <Field label="Email">
            <input
              name="email"
              type="email"
              defaultValue={client?.email ?? ""}
              placeholder="anita@acme.com"
              className="input"
            />
          </Field>
          <Field label="Phone">
            <input
              name="phone"
              type="tel"
              defaultValue={client?.phone ?? ""}
              placeholder="+91 98765 43210"
              className="input"
            />
          </Field>
          <Field label="Website">
            <input
              name="website"
              type="url"
              defaultValue={client?.website ?? ""}
              placeholder="https://acme.com"
              className="input"
            />
          </Field>
        </div>
      </Section>

      {/* ── Billing ─────────────────────────────────────────── */}
      <Section icon={<Hash className="size-4" />} title="Billing details">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="GSTIN">
            <input
              name="gstin"
              type="text"
              defaultValue={client?.gstin ?? ""}
              placeholder="22AAAAA0000A1Z5"
              className="input font-mono tracking-widest"
            />
          </Field>
          <div className="hidden sm:block" />
          <Field label="Address" className="sm:col-span-2">
            <textarea
              name="address"
              rows={2}
              defaultValue={client?.address ?? ""}
              placeholder="Street, City, State, PIN"
              className="input"
            />
          </Field>
        </div>
      </Section>

      {/* ── Internal ────────────────────────────────────────── */}
      <Section icon={<Users className="size-4" />} title="Internal">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Account owner">
            <select
              name="owner_id"
              defaultValue={client?.owner_id ?? ""}
              className="input"
            >
              <option value="">— Unassigned —</option>
              {owners.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.full_name ?? o.email}
                </option>
              ))}
            </select>
          </Field>
          <div className="hidden sm:block" />
          <Field label="Internal notes" className="sm:col-span-2">
            <textarea
              name="notes"
              rows={3}
              defaultValue={client?.notes ?? ""}
              placeholder="Anything the team should know about this client."
              className="input"
            />
          </Field>
        </div>
      </Section>

      {/* ── Submit ──────────────────────────────────────────── */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--color-border)]">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] active:bg-[var(--color-brand-800)] disabled:opacity-60 px-5 py-2.5 text-white text-sm font-medium transition-colors shadow-sm"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          {isEdit ? "Save changes" : "Create client"}
        </button>
      </div>
    </form>
  );
}

/* ── Shared sub-components ──────────────────────────────────── */

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-[var(--color-brand-600)]">{icon}</span>
        <span className="text-sm font-semibold text-[var(--color-ink)]">
          {title}
        </span>
        <div className="flex-1 h-px bg-[var(--color-border)]" />
      </div>
      {children}
    </div>
  );
}

function Field({
  label,
  required,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="text-xs font-medium text-[var(--color-ink-muted)] mb-1.5 inline-block">
        {label}
        {required && (
          <span className="text-[var(--color-danger)] ml-0.5">*</span>
        )}
      </span>
      {children}
    </label>
  );
}
