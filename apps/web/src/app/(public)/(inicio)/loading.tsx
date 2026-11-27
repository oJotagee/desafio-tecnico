import { CampaignGridSkeleton } from '@/components/skeletons'
import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:py-14" aria-busy="true">
      <section className="mb-12 max-w-2xl">
        <Skeleton className="h-9 w-full sm:h-10" />
        <Skeleton className="mt-2 h-9 w-2/3 sm:hidden" />
        <div className="mt-4 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <Skeleton className="mt-6 h-10 w-48 rounded-lg" />
      </section>

      <Skeleton className="mb-4 h-6 w-40" />
      <CampaignGridSkeleton count={6} />
    </main>
  )
}
