import { PageSkeleton, SkeletonBlock, SkeletonTable } from "@/components/skeleton";

export default function AttendanceLoading() {
  return (
    <PageSkeleton>
      <div className="mt-8 flex items-center gap-6">
        <SkeletonBlock className="h-11 w-32 rounded-md" />
        <SkeletonBlock className="h-8 w-24" />
      </div>
      <div className="mt-10">
        <SkeletonTable rows={5} />
      </div>
    </PageSkeleton>
  );
}
