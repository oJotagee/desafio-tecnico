import { ProgressSkeleton } from '@/components/skeletons'
import { Skeleton } from '@/components/ui/skeleton'
import { DonationHistorySkeleton } from '../../doacoes/_components/donation-history'

export default function Loading() {
  return (
    <div aria-busy="true">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-8 w-3/4 max-w-md" />
          <Skeleton className="mt-2 h-4 w-40" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 flex-1 rounded-lg sm:w-32 sm:flex-none" />
          <Skeleton className="h-9 flex-1 rounded-lg sm:w-36 sm:flex-none" />
        </div>
      </div>

      <div className="mt-6 rounded-2xl border bg-card p-5">
        <ProgressSkeleton />
        <div className="mt-5 grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-4">
          {['a', 'b', 'c', 'd'].map((key) => (
            <div key={key}>
              <Skeleton className="h-4 w-20" />
              <Skeleton className="mt-1.5 h-6 w-24" />
            </div>
          ))}
        </div>
      </div>

      <Skeleton className="mt-10 mb-4 h-6 w-24" />
      <DonationHistorySkeleton showCampaign={false} />
    </div>
  )
}
