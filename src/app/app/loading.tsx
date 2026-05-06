import { PageSkeleton, SkeletonStatGrid, SkeletonTable } from "@/components/skeleton";

export default function EmployeeOverviewLoading() {
  return (
    <PageSkeleton>
      <SkeletonStatGrid count={3} />
      <div className="mt-10">
        <SkeletonTable rows={3} />
      </div>
    </PageSkeleton>
  );
}
