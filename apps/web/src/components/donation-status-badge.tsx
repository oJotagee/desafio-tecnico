import { cn } from 'cn'

import type { DonationStatus } from '@/lib/types'

export const STATUS_LABEL: Record<DonationStatus, string> = {
  pending: 'Aguardando pagamento',
  approved: 'Aprovada',
  declined: 'Recusada',
  failed: 'Falhou',
  cancelled: 'Cancelada',
  refunded: 'Estornada',
  expired: 'Expirada',
}

const STATUS_STYLE: Record<DonationStatus, string> = {
  pending: 'bg-amber-100 text-amber-900',
  approved: 'bg-emerald-100 text-emerald-900',
  declined: 'bg-red-100 text-red-900',
  failed: 'bg-red-100 text-red-900',
  cancelled: 'bg-stone-200 text-stone-800',
  refunded: 'bg-sky-100 text-sky-900',
  expired: 'bg-stone-200 text-stone-800',
}

export function DonationStatusBadge({
  status,
  className,
}: {
  status: DonationStatus
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        STATUS_STYLE[status],
        className,
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  )
}
