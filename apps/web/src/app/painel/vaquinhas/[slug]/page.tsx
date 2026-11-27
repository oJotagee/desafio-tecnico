import { ExternalLinkIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { CampaignProgress } from '@/components/campaign-progress'
import { buttonVariants } from '@/components/ui/button'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { getMyCampaigns } from '../../_data-access/panel'
import { DonationHistory } from '../../doacoes/_components/donation-history'
import { CopyLinkButton } from './_components/copy-link-button'

export const metadata: Metadata = { title: 'Minha vaquinha' }

export default async function MyCampaignPage({ params }: PageProps<'/painel/vaquinhas/[slug]'>) {
  const { slug } = await params

  // Só acha vaquinhas do próprio usuário; de outra pessoa vira 404.
  const campaign = (await getMyCampaigns()).items.find((item) => item.slug === slug)

  if (!campaign) notFound()

  const missingCents = Math.max(0, campaign.goalCents - campaign.raisedCents)

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">{campaign.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Criada em {formatDateTime(campaign.createdAt)}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <CopyLinkButton slug={campaign.slug} />
          <Link
            href={`/vaquinhas/${campaign.slug}`}
            className={buttonVariants({ variant: 'outline', className: 'flex-1 sm:flex-none' })}
          >
            <ExternalLinkIcon />
            Página pública
          </Link>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border bg-card p-5">
        <CampaignProgress {...campaign} />
        <dl className="mt-5 grid grid-cols-2 gap-4 border-t pt-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted-foreground">Arrecadado</dt>
            <dd className="mt-0.5 text-lg font-semibold">{formatCurrency(campaign.raisedCents)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Meta</dt>
            <dd className="mt-0.5 text-lg font-semibold">{formatCurrency(campaign.goalCents)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Faltam</dt>
            <dd className="mt-0.5 text-lg font-semibold">{formatCurrency(missingCents)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Doações aprovadas</dt>
            <dd className="mt-0.5 text-lg font-semibold">{campaign.donationsCount}</dd>
          </div>
        </dl>
      </div>

      <h2 className="mt-10 mb-4 text-lg font-semibold">Doações</h2>
      <DonationHistory campaignId={campaign.id} />
    </div>
  )
}
