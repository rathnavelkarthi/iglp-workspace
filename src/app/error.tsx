"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-[var(--color-canvas)] text-center">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-danger)] mb-4">
        Something went wrong
      </p>
      <h1 className="text-4xl font-serif mb-3">Unexpected error.</h1>
      <p className="text-[var(--color-ink-muted)] max-w-md leading-relaxed mb-8">
        {error.message || "An unexpected error occurred. Please try again."}
      </p>
      <button
        onClick={reset}
        className="inline-flex items-center gap-2 rounded-md bg-[var(--color-ink)] hover:bg-[var(--color-ink-muted)] px-5 py-2.5 text-[var(--color-canvas)] text-sm font-medium transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
