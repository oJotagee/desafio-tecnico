import { PlusIcon, SproutIcon } from 'lucide-react'
import Link from 'next/link'

import { CampaignCard } from '@/components/campaign-card'
import { buttonVariants } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { getMyCampaigns } from '../_data-access/panel'

export default async function PanelPage() {
  const { items } = await getMyCampaigns()

  if (items.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SproutIcon />
          </EmptyMedia>
          <EmptyTitle>Você ainda não criou uma vaquinha</EmptyTitle>
          <EmptyDescription>Conte a história, defina a meta e compartilhe o link.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/painel/nova" className={buttonVariants()}>
            <PlusIcon />
            Criar vaquinha
          </Link>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((campaign) => (
        <CampaignCard
          key={campaign.id}
          campaign={campaign}
          href={`/painel/vaquinhas/${campaign.slug}`}
        />
      ))}
    </div>
  )
}
