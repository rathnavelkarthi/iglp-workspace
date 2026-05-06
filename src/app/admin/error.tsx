"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-lg mx-auto py-20 px-6 text-center">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-danger)] mb-4">
        Error
      </p>
      <h2 className="text-3xl mb-3">Something broke.</h2>
      <p className="text-[var(--color-ink-muted)] leading-relaxed mb-8">
        {error.message || "An unexpected error occurred in the admin panel."}
      </p>
      <div className="flex items-center justify-center gap-4">
        <button
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-md bg-[var(--color-ink)] hover:bg-[var(--color-ink-muted)] px-4 py-2 text-[var(--color-canvas)] text-sm font-medium transition-colors"
        >
          Try again
        </button>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Dashboard
        </Link>
      </div>
    </div>
  );
}
