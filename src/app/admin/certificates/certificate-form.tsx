"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Loader2,
  Save,
  GraduationCap,
  CheckCircle2,
  Star,
  UserRound,
  Briefcase,
  Quote,
} from "lucide-react";
import { createCertificate } from "@/lib/certificates/actions";

type Person = {
  id: string;
  full_name: string | null;
  email: string;
  role: string;
};

const CERT_TYPES = [
  {
    value: "internship" as const,
    label: "Internship",
    description: "For completing an internship programme",
    Icon: GraduationCap,
    active: "bg-violet-50 text-violet-700 border-violet-300 ring-violet-400",
    iconActive: "text-violet-600",
  },
  {
    value: "completion" as const,
    label: "Completion",
    description: "For finishing a course or project",
    Icon: CheckCircle2,
    active:
      "bg-emerald-50 text-emerald-700 border-emerald-300 ring-emerald-400",
    iconActive: "text-emerald-600",
  },
  {
    value: "appreciation" as const,
    label: "Appreciation",
    description: "Recognising outstanding contribution",
    Icon: Star,
    active: "bg-amber-50 text-amber-700 border-amber-300 ring-amber-400",
    iconActive: "text-amber-600",
  },
] as const;

type CertType = (typeof CERT_TYPES)[number]["value"];

export function CertificateForm({ people }: { people: Person[] }) {
  const [state, action, pending] = useActionState(createCertificate, null);
  const [type, setType] = useState<CertType>("internship");

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);

  const interns = people.filter((p) => p.role === "intern");
  const employees = people.filter((p) => p.role === "employee");
  const showDates = type !== "appreciation";

  return (
    <form action={action} className="space-y-8">
      {/* ── Type selector ────────────────────────────────────── */}
      <div>
        <p className="text-xs font-medium text-[var(--color-ink-muted)] mb-3">
          Certificate type <span className="text-[var(--color-danger)]">*</span>
        </p>
        <input type="hidden" name="type" value={type} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {CERT_TYPES.map(
            ({ value, label, description, Icon, active, iconActive }) => {
              const isActive = type === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setType(value)}
                  className={`text-left rounded-xl border p-4 transition-all duration-150 ${
                    isActive
                      ? `${active} ring-2 ring-offset-1`
                      : "border-[var(--color-border)] bg-[var(--color-surface-muted)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface)]"
                  }`}
                >
                  <Icon
                    className={`size-6 mb-2.5 ${isActive ? iconActive : "text-[var(--color-ink-subtle)]"}`}
                  />
                  <p
                    className={`text-sm font-semibold mb-0.5 ${isActive ? "" : "text-[var(--color-ink)]"}`}
                  >
                    {label}
                  </p>
                  <p
                    className={`text-xs leading-relaxed ${isActive ? "opacity-70" : "text-[var(--color-ink-subtle)]"}`}
                  >
                    {description}
                  </p>
                </button>
              );
            },
          )}
        </div>
      </div>

      {/* ── Recipient ───────────────────────────────────────── */}
      <Section icon={<UserRound className="size-4" />} title="Recipient">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Person" required>
            <select name="user_id" required defaultValue="" className="input">
              <option value="" disabled>
                Choose a recipient…
              </option>
              {interns.length > 0 && (
                <optgroup label="Interns">
                  {interns.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name ?? p.email}
                    </option>
                  ))}
                </optgroup>
              )}
              {employees.length > 0 && (
                <optgroup label="Employees">
                  {employees.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name ?? p.email}
                    </option>
                  ))}
                </optgroup>
              )}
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
        </div>
      </Section>

      {/* ── Role details ─────────────────────────────────────── */}
      <Section icon={<Briefcase className="size-4" />} title="Role details">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Designation">
            <input
              name="designation"
              type="text"
              placeholder={
                type === "internship"
                  ? "e.g. Web Development Intern"
                  : "e.g. Frontend Developer"
              }
              className="input"
            />
          </Field>

          <Field label="Project title">
            <input
              name="project_title"
              type="text"
              placeholder="e.g. Customer onboarding portal"
              className="input"
            />
          </Field>

          {showDates && (
            <>
              <Field label="Start date">
                <input name="start_date" type="date" className="input" />
              </Field>
              <Field label="End date">
                <input name="end_date" type="date" className="input" />
              </Field>
            </>
          )}
        </div>
      </Section>

      {/* ── Performance remark ──────────────────────────────── */}
      <Section icon={<Quote className="size-4" />} title="Performance remark">
        <Field label="Optional — printed on the certificate">
          <textarea
            name="performance_remark"
            rows={3}
            placeholder="e.g. Demonstrated exceptional initiative and delivered high-quality work throughout the programme."
            className="input"
          />
        </Field>
      </Section>

      {/* ── Submit ──────────────────────────────────────────── */}
      <div className="flex justify-end pt-4 border-t border-[var(--color-border)]">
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
          Issue certificate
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
