"use client";

import { useActionState } from "react";
import { Loader2, Mail, CheckCircle2 } from "lucide-react";
import { signInWithMagicLink } from "@/lib/auth/actions";

export function MagicLinkForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signInWithMagicLink, null);

  if (state?.ok) {
    return (
      <div className="rounded-lg border border-[var(--color-brand-200)] bg-[var(--color-brand-50)] p-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="size-5 text-[var(--color-brand-700)] mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-[var(--color-brand-900)]">
              Check your inbox
            </p>
            <p className="mt-1 text-sm text-[var(--color-brand-800)] leading-relaxed">
              We sent a sign-in link to{" "}
              <span className="font-mono">{state.email}</span>. It expires in
              one hour.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <label className="block">
        <span className="text-sm font-medium text-[var(--color-ink)] mb-1.5 block">
          Admin email
        </span>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[var(--color-ink-subtle)]" />
          <input
            type="email"
            name="email"
            required
            autoFocus
            autoComplete="email"
            placeholder="admin@company.com"
            className="w-full rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] pl-10 pr-3 py-2.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:border-[var(--color-brand-500)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-500)]/20 transition-colors"
          />
        </div>
      </label>

      {state?.ok === false ? (
        <p className="text-sm text-[var(--color-danger)]">{state.message}</p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2.5 text-white text-sm font-medium transition-colors"
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Sending link…
          </>
        ) : (
          "Email me a sign-in link"
        )}
      </button>
    </form>
  );
}
