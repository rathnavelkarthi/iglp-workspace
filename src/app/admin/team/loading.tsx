import { PageSkeleton, SkeletonCard, SkeletonTable } from "@/components/skeleton";

export default function AdminTeamLoading() {
  return (
    <PageSkeleton>
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-8">
        <SkeletonCard />
        <SkeletonTable rows={5} />
      </div>
    </PageSkeleton>
  );
}
