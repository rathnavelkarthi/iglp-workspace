import { PageSkeleton, SkeletonTable } from "@/components/skeleton";

export default function AdminAttendanceLoading() {
  return <PageSkeleton stats={3} table />;
}
