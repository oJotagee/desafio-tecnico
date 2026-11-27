import { formatCurrency, progress } from '@/lib/format'

interface CampaignProgressProps {
  raisedCents: number
  goalCents: number
  donationsCount: number
}

export function CampaignProgress({
  raisedCents,
  goalCents,
  donationsCount,
}: CampaignProgressProps) {
  const percent = progress(raisedCents, goalCents)

  return (
    <div>
      <div
        className="h-2 overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Arrecadado"
      >
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2 text-sm">
        <span>
          <strong className="font-semibold">{formatCurrency(raisedCents)}</strong>
          <span className="text-muted-foreground"> de {formatCurrency(goalCents)}</span>
        </span>
        <span className="text-muted-foreground">
          {donationsCount} {donationsCount === 1 ? 'doação' : 'doações'}
        </span>
      </div>
    </div>
  )
}
