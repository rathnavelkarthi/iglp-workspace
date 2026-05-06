import { PageSkeleton, SkeletonCard, SkeletonTable } from "@/components/skeleton";

export default function AdminTasksLoading() {
  return (
    <PageSkeleton>
      <div className="mt-8">
        <SkeletonCard className="max-w-lg mb-8" />
      </div>
      <SkeletonTable rows={6} />
    </PageSkeleton>
  );
}
