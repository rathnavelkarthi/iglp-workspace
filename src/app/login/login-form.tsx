"use client";

import { useActionState } from "react";
import { Loader2, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { signInWithPassword } from "@/lib/auth/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(signInWithPassword, null);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-[var(--color-ink)] mb-1.5 block">
          Work email
        </span>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[var(--color-ink-subtle)]" />
          <input
            type="email"
            name="email"
            required
            autoFocus
            autoComplete="email"
            placeholder="you@company.com"
            className="w-full rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] pl-10 pr-3 py-2.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:border-[var(--color-brand-500)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-500)]/20 transition-colors"
          />
        </div>
      </label>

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
            autoComplete="current-password"
            placeholder="Your password"
            className="w-full rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] pl-10 pr-10 py-2.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:border-[var(--color-brand-500)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-500)]/20 transition-colors"
          />
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((p) => !p)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-colors"
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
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
            Signing in…
          </>
        ) : (
          "Sign in"
        )}
      </button>
    </form>
  );
}
