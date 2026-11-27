import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { CampaignProgress } from '@/components/campaign-progress'
import { PageBreadcrumb } from '@/components/page-breadcrumb'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { getCampaign } from '../../_data-access/campaigns'
import { DonationForm } from './_components/donation-form'

export async function generateMetadata({
  params,
}: PageProps<'/vaquinhas/[slug]'>): Promise<Metadata> {
  const campaign = await getCampaign((await params).slug)

  return { title: campaign?.title ?? 'Vaquinha' }
}

export default async function CampaignPage({ params }: PageProps<'/vaquinhas/[slug]'>) {
  const campaign = await getCampaign((await params).slug)

  if (!campaign) notFound()

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
      <PageBreadcrumb items={[{ label: campaign.title }]} className="mb-6" />

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <article className="min-w-0">
          <p className="text-sm text-muted-foreground">Vaquinha de {campaign.ownerName}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance">
            {campaign.title}
          </h1>
          <div className="mt-6 rounded-2xl border bg-card p-5">
            <CampaignProgress {...campaign} />
          </div>
          <p className="mt-6 leading-relaxed whitespace-pre-line">{campaign.description}</p>

          <h2 className="mt-10 mb-3 font-semibold">Últimas doações</h2>
          {campaign.recentDonations.length === 0 ? (
            <p className="text-sm text-muted-foreground">Seja a primeira pessoa a doar.</p>
          ) : (
            <ul className="divide-y rounded-2xl border bg-card">
              {campaign.recentDonations.map((donation) => (
                <li key={donation.id} className="p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">{donation.donorName}</span>
                    <span className="text-sm font-semibold text-primary">
                      {formatCurrency(donation.amountCents)}
                    </span>
                  </div>
                  {donation.message && (
                    <p className="mt-1 text-sm text-muted-foreground">“{donation.message}”</p>
                  )}
                  <p className="mt-1 text-xs text-faint">{formatDateTime(donation.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </article>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="mb-4 font-semibold">Fazer uma doação</h2>
            <DonationForm campaignId={campaign.id} />
          </div>
        </aside>
      </div>
    </main>
  )
}
