"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { setPassword } from "@/lib/auth/set-password-action";

export function SetPasswordForm() {
  const [state, action, pending] = useActionState(setPassword, null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      const timer = setTimeout(() => router.push("/app"), 1200);
      return () => clearTimeout(timer);
    }
  }, [state?.ok, router]);

  if (state?.ok) {
    return (
      <div className="rounded-lg border border-[var(--color-brand-200)] bg-[var(--color-brand-50)] p-5">
        <p className="text-sm font-medium text-[var(--color-brand-900)]">
          Password set successfully!
        </p>
        <p className="mt-1 text-sm text-[var(--color-brand-800)]">
          Redirecting to your workspace…
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-[var(--color-ink)] mb-1.5 block">
          Password
        </span>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[var(--color-ink-subtle)]" />
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            required
            minLength={8}
            maxLength={72}
            autoFocus
            placeholder="At least 8 characters"
            className="w-full rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] pl-10 pr-10 py-2.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:border-[var(--color-brand-500)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-500)]/20 transition-colors"
          />
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((p) => !p)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-colors"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {state?.fieldErrors?.password && (
          <p className="text-xs text-[var(--color-danger)] mt-1">{state.fieldErrors.password}</p>
        )}
      </label>

      <label className="block">
        <span className="text-sm font-medium text-[var(--color-ink)] mb-1.5 block">
          Confirm password
        </span>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[var(--color-ink-subtle)]" />
          <input
            type={showConfirm ? "text" : "password"}
            name="confirm"
            required
            minLength={8}
            maxLength={72}
            placeholder="Type it again"
            className="w-full rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] pl-10 pr-10 py-2.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:border-[var(--color-brand-500)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-500)]/20 transition-colors"
          />
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowConfirm((p) => !p)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-colors"
          >
            {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {state?.fieldErrors?.confirm && (
          <p className="text-xs text-[var(--color-danger)] mt-1">{state.fieldErrors.confirm}</p>
        )}
      </label>

      {state?.ok === false && !state.fieldErrors && (
        <p className="text-sm text-[var(--color-danger)]">{state.message}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2.5 text-white text-sm font-medium transition-colors"
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Setting password…
          </>
        ) : (
          "Set password & continue"
        )}
      </button>
    </form>
  );
}
