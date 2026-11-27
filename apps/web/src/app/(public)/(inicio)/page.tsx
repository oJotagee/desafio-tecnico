import { HeartHandshakeIcon } from 'lucide-react'
import Link from 'next/link'

import { CampaignCard } from '@/components/campaign-card'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { getCampaigns } from '../_data-access/campaigns'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const { items } = await getCampaigns()

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:py-14">
      <section className="mb-12 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Junte quem quer ajudar. Receba por PIX.
        </h1>
        <p className="mt-3 text-muted-foreground text-pretty">
          Crie uma vaquinha em um minuto, compartilhe o link e acompanhe cada doação. Os pagamentos
          passam pelo gateway Juntos Se Faz, em ambiente de testes.
        </p>
        <Link href="/painel/nova" className={buttonVariants({ size: 'lg', className: 'mt-6' })}>
          Criar minha vaquinha
        </Link>
      </section>

      <h2 className="mb-4 text-lg font-semibold">Vaquinhas abertas</h2>

      {items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HeartHandshakeIcon />
            </EmptyMedia>
            <EmptyTitle>Nenhuma vaquinha ainda</EmptyTitle>
            <EmptyDescription>Crie a primeira e compartilhe com quem pode ajudar.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </div>
      )}
    </main>
  )
}
