"use client";

import { useActionState, useTransition } from "react";
import { toast } from "sonner";
import { clockIn, clockOut, type AttendanceState } from "@/lib/attendance/actions";

export function ClockInButton() {
  const [isPending, startTransition] = useTransition();

  function onClick() {
    startTransition(async () => {
      const result = await clockIn();
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <button
      onClick={onClick}
      disabled={isPending}
      className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-700)] text-white text-sm font-medium transition-colors disabled:opacity-60"
    >
      {isPending ? "Starting…" : "Clock in"}
    </button>
  );
}

export function ClockOutForm() {
  const [state, formAction, isPending] = useActionState<AttendanceState | null, FormData>(
    clockOut,
    null
  );

  // surface toast on state change
  if (state && typeof window !== "undefined") {
    queueMicrotask(() => {
      if (state.ok) toast.success(state.message);
      else toast.error(state.message);
    });
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label className="block">
        <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
          Notes (optional)
        </span>
        <input
          name="notes"
          type="text"
          maxLength={500}
          placeholder="What did you get done?"
          className="mt-1.5 w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:border-[var(--color-brand-500)] focus:outline-none"
        />
      </label>
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-md bg-[var(--color-ink)] hover:bg-[var(--color-ink-muted)] text-[var(--color-canvas)] text-sm font-medium transition-colors disabled:opacity-60"
      >
        {isPending ? "Closing…" : "Clock out"}
      </button>
    </form>
  );
}
