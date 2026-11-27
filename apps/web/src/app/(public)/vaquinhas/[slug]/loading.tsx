import { BreadcrumbSkeleton, FieldSkeleton, ProgressSkeleton } from '@/components/skeletons'
import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10" aria-busy="true">
      <BreadcrumbSkeleton className="mb-6" />

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-2 h-9 w-3/4" />
          <div className="mt-6 rounded-2xl border bg-card p-5">
            <ProgressSkeleton />
          </div>
          <div className="mt-6 space-y-2.5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>

          <Skeleton className="mt-10 mb-3 h-5 w-36" />
          <div className="divide-y rounded-2xl border bg-card">
            {['a', 'b', 'c'].map((key) => (
              <div key={key} className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <Skeleton className="mt-2 h-4 w-3/5" />
                <Skeleton className="mt-2 h-3 w-28" />
              </div>
            ))}
          </div>
        </div>

        <aside className="lg:self-start">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <Skeleton className="mb-4 h-5 w-36" />
            <div className="flex flex-col gap-7">
              <div className="flex gap-2">
                <Skeleton className="h-9 flex-1 rounded-lg" />
                <Skeleton className="h-9 flex-1 rounded-lg" />
                <Skeleton className="h-9 flex-1 rounded-lg" />
              </div>
              <FieldSkeleton />
              <FieldSkeleton />
              <FieldSkeleton description />
              <FieldSkeleton tall />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}
