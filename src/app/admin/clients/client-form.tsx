"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { createClient, updateClient } from "@/lib/clients/actions";

const STATUSES = [
  { value: "lead", label: "Lead" },
  { value: "contacted", label: "Contacted" },
  { value: "onboarded", label: "Onboarded" },
  { value: "converted", label: "Converted" },
  { value: "dormant", label: "Dormant" },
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
  const action = isEdit
    ? updateClient.bind(null, client!.id)
    : createClient;
  const [state, formAction, pending] = useActionState(action, null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Field label="Company name" required>
          <input
            name="company_name"
            type="text"
            required
            defaultValue={client?.company_name ?? ""}
            placeholder="Acme Corp Pvt Ltd"
            className="input"
          />
        </Field>
        <Field label="Status">
          <select
            name="status"
            defaultValue={client?.status ?? "lead"}
            className="input"
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Primary contact name">
          <input
            name="contact_name"
            type="text"
            defaultValue={client?.contact_name ?? ""}
            placeholder="Anita Rao"
            className="input"
          />
        </Field>
        <Field label="Source">
          <input
            name="source"
            type="text"
            defaultValue={client?.source ?? ""}
            placeholder="Referral, LinkedIn, …"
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
            placeholder="+91 98xxxxxxxx"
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
        <Field label="GSTIN">
          <input
            name="gstin"
            type="text"
            defaultValue={client?.gstin ?? ""}
            placeholder="22AAAAA0000A1Z5"
            className="input"
          />
        </Field>

        <Field label="Owner (internal)" className="md:col-span-2">
          <select
            name="owner_id"
            defaultValue={client?.owner_id ?? ""}
            className="input"
          >
            <option value="">Unassigned</option>
            {owners.map((o) => (
              <option key={o.id} value={o.id}>
                {o.full_name ?? o.email}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Address" className="md:col-span-2">
          <textarea
            name="address"
            rows={2}
            defaultValue={client?.address ?? ""}
            className="input"
          />
        </Field>

        <Field label="Internal notes" className="md:col-span-2">
          <textarea
            name="notes"
            rows={4}
            defaultValue={client?.notes ?? ""}
            placeholder="Anything the team should know about this client."
            className="input"
          />
        </Field>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] disabled:opacity-60 px-4 py-2.5 text-white text-sm font-medium transition-colors"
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
        {required ? <span className="text-red-500"> *</span> : null}
      </span>
      {children}
    </label>
  );
}
