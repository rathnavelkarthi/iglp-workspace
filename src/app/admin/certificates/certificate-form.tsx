"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { createCertificate } from "@/lib/certificates/actions";

type Person = {
  id: string;
  full_name: string | null;
  email: string;
  role: string;
};

export function CertificateForm({ people }: { people: Person[] }) {
  const [state, action, pending] = useActionState(createCertificate, null);
  const [type, setType] = useState<"internship" | "completion" | "appreciation">(
    "internship"
  );

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);

  const interns = people.filter((p) => p.role === "intern");
  const employees = people.filter((p) => p.role === "employee");

  return (
    <form action={action} className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Field label="Certificate type" required>
          <select
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value as any)}
            className="input"
          >
            <option value="internship">Internship</option>
            <option value="completion">Completion</option>
            <option value="appreciation">Appreciation</option>
          </select>
        </Field>

        <Field label="Recipient" required>
          <select name="user_id" required defaultValue="" className="input">
            <option value="" disabled>
              Choose a person…
            </option>
            {interns.length > 0 ? (
              <optgroup label="Interns">
                {interns.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name ?? p.email}
                  </option>
                ))}
              </optgroup>
            ) : null}
            {employees.length > 0 ? (
              <optgroup label="Employees">
                {employees.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name ?? p.email}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </select>
        </Field>

        <Field label="Issue date" required>
          <input
            name="issue_date"
            type="date"
            required
            defaultValue={new Date().toISOString().slice(0, 10)}
            className="input"
          />
        </Field>

        <Field label="Designation">
          <input
            name="designation"
            type="text"
            placeholder={
              type === "internship" ? "e.g. Web Development Intern" : ""
            }
            className="input"
          />
        </Field>

        {type !== "appreciation" ? (
          <>
            <Field label="Start date">
              <input name="start_date" type="date" className="input" />
            </Field>
            <Field label="End date">
              <input name="end_date" type="date" className="input" />
            </Field>
          </>
        ) : null}

        <Field label="Project title" className="md:col-span-2">
          <input
            name="project_title"
            type="text"
            placeholder="e.g. Customer onboarding portal"
            className="input"
          />
        </Field>

        <Field label="Performance remark (optional)" className="md:col-span-2">
          <textarea
            name="performance_remark"
            rows={3}
            placeholder="A short quote about their performance — appears on the certificate."
            className="input"
          />
        </Field>
      </div>

      <div className="flex justify-end pt-2">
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
          Issue certificate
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
