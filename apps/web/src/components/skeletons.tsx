import { cn } from 'cn'

import { Skeleton } from '@/components/ui/skeleton'

// Peças de carregamento com as mesmas medidas dos componentes reais.

export function CampaignCardSkeleton() {
  return (
    <div className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm">
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="mt-1.5 h-3 w-24" />
      <div className="mt-3 mb-5 space-y-2">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-2/3" />
      </div>
      <ProgressSkeleton />
    </div>
  )
}

export function CampaignGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: lista estática
        <CampaignCardSkeleton key={index} />
      ))}
    </div>
  )
}

export function ProgressSkeleton() {
  return (
    <div>
      <Skeleton className="h-2 w-full rounded-full" />
      <div className="mt-2 flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  )
}

export function BreadcrumbSkeleton({ className }: { className?: string }) {
  return <Skeleton className={cn('h-5 w-48', className)} />
}

// Label + campo (input, ou textarea com `tall`), no espaçamento do Field.
export function FieldSkeleton({ tall, description }: { tall?: boolean; description?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-4 w-24" />
      <Skeleton className={cn('w-full rounded-lg', tall ? 'h-28' : 'h-9')} />
      {description && <Skeleton className="h-4 w-4/5" />}
    </div>
  )
}
