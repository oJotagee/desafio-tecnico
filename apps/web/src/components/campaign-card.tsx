import Link from 'next/link'

import type { Campaign } from '@/lib/types'
import { CampaignProgress } from './campaign-progress'

export function CampaignCard({ campaign, href }: { campaign: Campaign; href?: string }) {
  return (
    <Link
      href={href ?? `/vaquinhas/${campaign.slug}`}
      className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm transition hover:border-primary/40 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <h3 className="line-clamp-2 font-semibold">{campaign.title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">por {campaign.ownerName}</p>
      <p className="mt-3 mb-5 line-clamp-3 flex-1 text-sm text-muted-foreground">
        {campaign.description}
      </p>
      <CampaignProgress {...campaign} />
    </Link>
  )
}
