'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronLeftIcon, ChevronRightIcon, InboxIcon, RotateCwIcon } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { DonationStatusBadge, STATUS_LABEL } from '@/components/donation-status-badge'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { type DonationStatus, donationStatuses } from '@/lib/types'
import { getDonationHistory } from '../../_data-access/panel'

type Filter = DonationStatus | 'all'

const FILTERS: Filter[] = ['all', ...donationStatuses]

// Sem campaignId: todas as vaquinhas do usuário. Com campaignId: só aquela, sem a coluna Vaquinha.
export function DonationHistory({ campaignId }: { campaignId?: string }) {
  const showCampaign = !campaignId

  const [status, setStatus] = useState<Filter>('all')

  const [page, setPage] = useState(1)

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['donation-history', campaignId, status, page],
    queryFn: async () => {
      const result = await getDonationHistory(page, status, campaignId)

      if (result.error !== undefined) throw new Error(result.error)

      return result.data
    },
    placeholderData: keepPreviousData,
  })

  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1

  function changeFilter(next: Filter) {
    setStatus(next)

    setPage(1)
  }

  return (
    <div>
      <fieldset className="mb-4 flex flex-wrap gap-2">
        <legend className="sr-only">Filtrar por status</legend>
        {FILTERS.map((filter) => (
          <Button
            key={filter}
            size="sm"
            variant={status === filter ? 'default' : 'outline'}
            aria-pressed={status === filter}
            onClick={() => changeFilter(filter)}
          >
            {filter === 'all' ? 'Todas' : STATUS_LABEL[filter]}
          </Button>
        ))}
      </fieldset>

      {isLoading ? (
        <DonationTableSkeleton showCampaign={showCampaign} />
      ) : isError ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Não foi possível carregar</EmptyTitle>
            <EmptyDescription>{error.message}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => refetch()}>
              <RotateCwIcon />
              Tentar de novo
            </Button>
          </EmptyContent>
        </Empty>
      ) : !data || data.items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <InboxIcon />
            </EmptyMedia>
            <EmptyTitle>Nenhuma doação aqui</EmptyTitle>
            <EmptyDescription>
              {status === 'all'
                ? showCampaign
                  ? 'As doações para as suas vaquinhas aparecem nesta lista.'
                  : 'Quando alguém doar para esta vaquinha, a doação aparece aqui.'
                : 'Nenhuma doação com esse status.'}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className={isFetching ? 'opacity-70' : undefined}>
          <ul className="divide-y rounded-2xl border bg-card sm:hidden">
            {data.items.map((donation) => (
              <li key={donation.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{donation.donorName}</p>
                    <p className="truncate text-xs text-muted-foreground">{donation.donorEmail}</p>
                  </div>
                  <span className="shrink-0 font-semibold">
                    {formatCurrency(donation.amountCents)}
                  </span>
                </div>
                {showCampaign && (
                  <Link
                    href={`/painel/vaquinhas/${donation.campaign.slug}`}
                    className="mt-2 block truncate text-sm hover:underline"
                  >
                    {donation.campaign.title}
                  </Link>
                )}
                <div className="mt-2 flex items-center justify-between gap-3">
                  <DonationStatusBadge status={donation.status} />
                  <Link
                    href={`/doacoes/${donation.id}`}
                    className="text-xs text-muted-foreground hover:underline"
                  >
                    {formatDateTime(donation.createdAt)}
                  </Link>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden rounded-2xl border bg-card sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Doador</TableHead>
                  {showCampaign && <TableHead>Vaquinha</TableHead>}
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((donation) => (
                  <TableRow key={donation.id}>
                    <TableCell>
                      <div className="font-medium">{donation.donorName}</div>
                      <div className="text-xs text-muted-foreground">{donation.donorEmail}</div>
                    </TableCell>
                    {showCampaign && (
                      <TableCell className="max-w-48 truncate">
                        <Link
                          href={`/painel/vaquinhas/${donation.campaign.slug}`}
                          className="hover:underline"
                        >
                          {donation.campaign.title}
                        </Link>
                      </TableCell>
                    )}
                    <TableCell className="text-right font-medium">
                      {formatCurrency(donation.amountCents)}
                    </TableCell>
                    <TableCell>
                      <DonationStatusBadge status={donation.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <Link href={`/doacoes/${donation.id}`} className="hover:underline">
                        {formatDateTime(donation.createdAt)}
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {data && data.total > data.limit && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Página {page} de {pages} · {data.total} doações
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Página anterior"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Próxima página"
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

const COLUMNS = ['Doador', 'Vaquinha', 'Valor', 'Status', 'Data'] as const

const FILTER_WIDTHS = ['w-14', 'w-20', 'w-20', 'w-20', 'w-16', 'w-20', 'w-20', 'w-20']

export function DonationTableSkeleton({ showCampaign = true }: { showCampaign?: boolean }) {
  return (
    <div aria-busy="true">
      <div className="divide-y rounded-2xl border bg-card sm:hidden">
        {['a', 'b', 'c', 'd'].map((key) => (
          <div key={key} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Skeleton className="h-5 w-28" />
                <Skeleton className="mt-1 h-3 w-36" />
              </div>
              <Skeleton className="h-5 w-16" />
            </div>
            {showCampaign && <Skeleton className="mt-2 h-4 w-40" />}
            <div className="mt-2 flex items-center justify-between">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>

      <div className="hidden rounded-2xl border bg-card sm:block">
        <Table>
          <TableHeader>
            <TableRow>
              {COLUMNS.filter((column) => showCampaign || column !== 'Vaquinha').map((column) => (
                <TableHead key={column} className={column === 'Valor' ? 'text-right' : undefined}>
                  {column}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {['a', 'b', 'c', 'd', 'e'].map((key) => (
              <TableRow key={key}>
                <TableCell>
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="mt-1.5 h-3 w-36" />
                </TableCell>
                {showCampaign && (
                  <TableCell>
                    <Skeleton className="h-4 w-40" />
                  </TableCell>
                )}
                <TableCell>
                  <Skeleton className="ml-auto h-4 w-16" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-20 rounded-full" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-28" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

export function DonationHistorySkeleton({ showCampaign = true }: { showCampaign?: boolean }) {
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTER_WIDTHS.map((width, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lista estática
          <Skeleton key={index} className={`h-8 rounded-lg ${width}`} />
        ))}
      </div>
      <DonationTableSkeleton showCampaign={showCampaign} />
    </div>
  )
}
