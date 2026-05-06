import { PageSkeleton, SkeletonStatGrid, SkeletonTable } from "@/components/skeleton";

export default function AdminDashboardLoading() {
  return (
    <PageSkeleton>
      <SkeletonStatGrid count={4} />
      <div className="mt-6">
        <SkeletonStatGrid count={3} />
      </div>
      <div className="mt-10">
        <SkeletonTable rows={4} />
      </div>
    </PageSkeleton>
  );
}
