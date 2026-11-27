import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageBreadcrumb } from '@/components/page-breadcrumb'
import { getDonation } from '../../_actions/donations'
import { DonationStatusView } from './_components/donation-status-view'

export const metadata: Metadata = { title: 'Sua doação', robots: { index: false } }

export default async function DonationPage({ params }: PageProps<'/doacoes/[id]'>) {
  const result = await getDonation((await params).id)

  if (result.error === 'Doação não encontrada.') notFound()

  if (result.error !== undefined) throw new Error(result.error)

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:py-10">
      <PageBreadcrumb
        items={[
          { label: result.data.campaign.title, href: `/vaquinhas/${result.data.campaign.slug}` },
          { label: 'Sua doação' },
        ]}
        className="mb-6"
      />
      <DonationStatusView initial={result.data} />
    </main>
  )
}
