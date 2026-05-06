import { PageSkeleton, SkeletonCard, SkeletonTable } from "@/components/skeleton";

export default function FilesLoading() {
  return (
    <PageSkeleton>
      <div className="mt-8">
        <SkeletonCard className="max-w-md mb-8" />
      </div>
      <SkeletonTable rows={4} />
    </PageSkeleton>
  );
}
