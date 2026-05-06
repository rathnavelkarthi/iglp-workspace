/** Reusable skeleton primitives for loading states. */

export function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`h-3 rounded bg-[var(--color-surface-muted)] animate-pulse ${className}`}
    />
  );
}

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-lg bg-[var(--color-surface-muted)] animate-pulse ${className}`}
    />
  );
}

export function SkeletonCard({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6 ${className}`}
    >
      <SkeletonLine className="w-24 mb-4" />
      <SkeletonBlock className="h-8 w-32 mb-2" />
      <SkeletonLine className="w-48" />
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
      <div className="border-b border-[var(--color-border)] px-4 py-3">
        <SkeletonLine className="w-40" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="px-4 py-3 border-b border-[var(--color-border)] last:border-0 flex items-center gap-4"
        >
          <SkeletonBlock className="size-8 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <SkeletonLine className="w-3/5" />
            <SkeletonLine className="w-2/5" />
          </div>
          <SkeletonBlock className="h-6 w-16 rounded" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonStatGrid({ count = 3 }: { count?: number }) {
  return (
    <div
      className={`grid gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden`}
      style={{ gridTemplateColumns: `repeat(${Math.min(count, 4)}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-[var(--color-surface)] p-5">
          <SkeletonLine className="w-20 mb-3" />
          <SkeletonBlock className="h-7 w-14" />
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton({
  heading = true,
  stats,
  table = false,
  children,
}: {
  heading?: boolean;
  stats?: number;
  table?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="max-w-6xl animate-in fade-in duration-200">
      {heading && (
        <div className="mb-8">
          <SkeletonLine className="w-16 mb-3" />
          <SkeletonBlock className="h-9 w-64 mb-2" />
          <SkeletonLine className="w-80" />
        </div>
      )}
      {stats && (
        <div className="mb-8">
          <SkeletonStatGrid count={stats} />
        </div>
      )}
      {table && <SkeletonTable />}
      {children}
    </div>
  );
}
