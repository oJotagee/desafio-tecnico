import { BreadcrumbSkeleton } from '@/components/skeletons'
import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:py-10" aria-busy="true">
      <BreadcrumbSkeleton className="mb-6 w-64" />

      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <div className="flex flex-col items-center">
          <Skeleton className="size-12 rounded-full" />
          <Skeleton className="mt-3 h-8 w-56" />
          <Skeleton className="mt-2 h-5 w-64 max-w-full" />
          <Skeleton className="mt-3 h-5 w-20 rounded-full" />
        </div>

        <div className="mt-6">
          <Skeleton className="mb-2 h-4 w-28" />
          <div className="flex gap-2">
            <Skeleton className="h-10 flex-1 rounded-lg" />
            <Skeleton className="h-9 w-24 rounded-lg" />
          </div>
          <Skeleton className="mt-2 h-3 w-4/5" />
        </div>

        <div className="mt-6 space-y-3 rounded-xl border border-dashed p-4">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-full" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-8 w-20 rounded-lg" />
            <Skeleton className="h-8 w-20 rounded-lg" />
            <Skeleton className="h-8 w-20 rounded-lg" />
          </div>
        </div>

        <div className="mt-6 space-y-2.5">
          {['a', 'b', 'c'].map((key) => (
            <div key={key} className="flex justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </div>

        <Skeleton className="mt-6 h-9 w-full rounded-lg" />
      </div>
    </main>
  )
}
