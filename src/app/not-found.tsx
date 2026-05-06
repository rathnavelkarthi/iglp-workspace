import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 bg-[var(--color-canvas)] text-center">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-4">
        404
      </p>
      <h1 className="text-5xl mb-3">Page not found.</h1>
      <p className="text-[var(--color-ink-muted)] max-w-sm leading-relaxed mb-8">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-brand-700)] hover:text-[var(--color-brand-800)] transition-colors"
      >
        <ArrowLeft className="size-3.5" />
        Back to home
      </Link>
    </main>
  );
}
