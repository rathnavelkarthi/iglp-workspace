import { PageSkeleton, SkeletonBlock } from "@/components/skeleton";

export default function TasksLoading() {
  return (
    <PageSkeleton>
      <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3"
          >
            <SkeletonBlock className="h-4 w-20" />
            <SkeletonBlock className="h-20 rounded-md" />
            <SkeletonBlock className="h-20 rounded-md" />
          </div>
        ))}
      </div>
    </PageSkeleton>
  );
}
