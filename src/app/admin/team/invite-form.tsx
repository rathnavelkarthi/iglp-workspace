"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Send } from "lucide-react";
import { inviteTeammate } from "@/lib/team/invite";

const DEPARTMENTS = [
  { value: "web-dev", label: "Web development" },
  { value: "app-dev", label: "App development" },
  { value: "research", label: "Research" },
  { value: "smm-analysis", label: "Social media analysis" },
  { value: "smm-marketing", label: "Social media marketing" },
  { value: "digital-marketing", label: "Digital marketing" },
  { value: "operations", label: "Operations" },
];

type InviteFormProps = { roles: { id: string; name: string }[] };

export function InviteForm({ roles }: InviteFormProps) {
  const [state, action, pending] = useActionState(inviteTeammate, null);
  const [role, setRole] = useState<"employee" | "admin" | "intern">("employee");

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);

  return (
    <form action={action} className="space-y-4">
      <Field label="Full name">
        <input
          name="full_name"
          type="text"
          required
          placeholder="Priya Sharma"
          className="input"
        />
      </Field>

      <Field label="Email">
        <input
          name="email"
          type="email"
          required
          placeholder="priya@company.com"
          className="input"
        />
      </Field>

      <Field label="Access role">
        <select
          name="role"
          value={role}
          onChange={(e) =>
            setRole(e.target.value as "employee" | "admin" | "intern")
          }
          className="input"
        >
          <option value="employee">Employee</option>
          <option value="intern">Intern</option>
          <option value="admin">Admin (full access)</option>
        </select>
      </Field>

      {role === "employee" ? (
        <Field label="Department">
          <select name="department" required defaultValue="" className="input">
            <option value="" disabled>
              Choose department…
            </option>
            {DEPARTMENTS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </Field>
      ) : (
        <input type="hidden" name="department" value="" />
      )}

      {/* Display role — sourced from the roles table, purely cosmetic */}
      {roles.length > 0 && (
        <Field label="Display role">
          <select name="role_id" defaultValue="" className="input">
            <option value="">None</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </Field>
      )}

      {role === "admin" ? (
        <p className="text-xs text-amber-700 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-300 border border-amber-200 dark:border-amber-900 rounded-md px-3 py-2">
          Admins get full access to all team data, expenses, files, and team
          management. Only invite people you fully trust.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2.5 text-white text-sm font-medium transition-colors"
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Sending…
          </>
        ) : (
          <>
            <Send className="size-4" />
            Send invite
          </>
        )}
      </button>

      <style>{`
        .input {
          width: 100%;
          border-radius: 0.375rem;
          border: 1px solid var(--color-border-strong);
          background: var(--color-surface);
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          color: var(--color-ink);
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .input::placeholder { color: var(--color-ink-subtle); }
        .input:focus {
          outline: none;
          border-color: var(--color-brand-500);
          box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-brand-500) 20%, transparent);
        }
      `}</style>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5 block">
        {label}
      </span>
      {children}
    </label>
  );
}
