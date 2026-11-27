import { FieldSkeleton } from '@/components/skeletons'
import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="max-w-xl">
      <Skeleton className="mb-2 h-7 w-40" />
      <Skeleton className="mb-6 h-4 w-72 max-w-full" />
      <div className="flex flex-col gap-7">
        <FieldSkeleton />
        <FieldSkeleton />
        <FieldSkeleton tall description />
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>
    </div>
  )
}
