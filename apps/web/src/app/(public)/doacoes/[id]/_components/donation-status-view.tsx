'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CopyIcon,
  FlaskConicalIcon,
  LoaderCircleIcon,
  XCircleIcon,
} from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

import { DonationStatusBadge } from '@/components/donation-status-badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatCurrency, formatDateTime } from '@/lib/format'
import type { Donation, SandboxAction } from '@/lib/types'
import { getDonation, simulateDonation } from '../../../_actions/donations'

const POLL_MS = 3000

const SANDBOX_ACTIONS: { action: SandboxAction; label: string; when: Donation['status'] }[] = [
  { action: 'approve', label: 'Simular pagamento aprovado', when: 'pending' },
  { action: 'decline', label: 'Simular recusa', when: 'pending' },
  { action: 'expire', label: 'Simular expiração', when: 'pending' },
  { action: 'cancel', label: 'Cancelar', when: 'pending' },
  { action: 'refund', label: 'Simular estorno', when: 'approved' },
]

const HEADLINE: Record<Donation['status'], string> = {
  pending: 'Pague o PIX para concluir',
  approved: 'Obrigado pela doação!',
  declined: 'O pagamento foi recusado',
  failed: 'O pagamento falhou',
  cancelled: 'Doação cancelada',
  refunded: 'Doação estornada',
  expired: 'O PIX expirou',
}

export function DonationStatusView({ initial }: { initial: Donation }) {
  const queryClient = useQueryClient()

  const queryKey = ['donation', initial.id]

  const { data: donation, isError } = useQuery({
    queryKey,
    queryFn: async () => {
      const result = await getDonation(initial.id)

      if (result.error !== undefined) throw new Error(result.error)

      return result.data
    },
    initialData: initial,
    // Enquanto está pendente, o status pode mudar por fora (webhook ou outra aba).
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? POLL_MS : false),
  })

  const simulate = useMutation({
    mutationFn: (action: SandboxAction) => simulateDonation(initial.id, action),
    onSuccess: (result) => {
      if (result.error !== undefined) {
        toast.error(result.error)

        return
      }

      queryClient.setQueryData(queryKey, result.data)

      toast.success('Status atualizado pelo gateway.')
    },
    onError: () => toast.error('Não foi possível falar com o servidor.'),
  })

  async function copyPix() {
    if (!donation.pixCode) return

    try {
      await navigator.clipboard.writeText(donation.pixCode)

      toast.success('Código PIX copiado.')
    } catch {
      toast.error('Não foi possível copiar. Selecione o código e copie manualmente.')
    }
  }

  const isPending = donation.status === 'pending'

  const isApproved = donation.status === 'approved'

  const StatusIcon = isApproved ? CheckCircle2Icon : isPending ? LoaderCircleIcon : XCircleIcon

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-sm">
      <div className="flex flex-col items-center text-center">
        <StatusIcon
          className={`size-12 ${isApproved ? 'text-primary' : isPending ? 'animate-spin text-amber-600 [animation-duration:3s]' : 'text-destructive'}`}
          aria-hidden="true"
        />
        <h1 className="mt-3 text-2xl font-semibold" aria-live="polite">
          {HEADLINE[donation.status]}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {formatCurrency(donation.amountCents)} para{' '}
          <Link href={`/vaquinhas/${donation.campaign.slug}`} className="font-medium underline">
            {donation.campaign.title}
          </Link>
        </p>
        <DonationStatusBadge status={donation.status} className="mt-3" />
      </div>

      {isPending && donation.pixCode && (
        <div className="mt-6">
          <p className="mb-2 text-sm font-medium">PIX copia e cola</p>
          <div className="flex gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg border bg-muted px-3 py-2 font-mono text-xs leading-6">
              {donation.pixCode}
            </code>
            <Button variant="outline" onClick={copyPix} aria-label="Copiar código PIX">
              <CopyIcon />
              Copiar
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Esta tela atualiza sozinha quando o pagamento for confirmado.
          </p>
        </div>
      )}

      {isError && (
        <p className="mt-4 text-center text-sm text-destructive" role="alert">
          Não conseguimos atualizar o status agora. Tentaremos de novo em instantes.
        </p>
      )}

      {SANDBOX_ACTIONS.some((item) => item.when === donation.status) && (
        <div className="mt-6 rounded-xl border border-dashed border-amber-300 bg-amber-50 p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-900">
            <FlaskConicalIcon className="size-4" aria-hidden="true" />
            Ambiente de testes
          </p>
          <p className="mt-1 mb-3 text-xs text-amber-900/80">
            O PIX do sandbox não pode ser pago de verdade. Use os botões para pedir ao gateway a
            mudança de status.
          </p>
          <div className="flex flex-wrap gap-2">
            {SANDBOX_ACTIONS.filter((item) => item.when === donation.status).map((item) => (
              <Button
                key={item.action}
                size="sm"
                variant={item.action === 'approve' ? 'default' : 'outline'}
                disabled={simulate.isPending}
                onClick={() => simulate.mutate(item.action)}
              >
                {simulate.isPending && simulate.variables === item.action && (
                  <LoaderCircleIcon className="animate-spin" />
                )}
                {item.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Doador</dt>
        <dd className="text-right">{donation.donorName}</dd>
        <dt className="text-muted-foreground">Criada em</dt>
        <dd className="text-right">{formatDateTime(donation.createdAt)}</dd>
        <dt className="text-muted-foreground">Atualizada em</dt>
        <dd className="text-right">{formatDateTime(donation.updatedAt)}</dd>
      </dl>

      <Link
        href={`/vaquinhas/${donation.campaign.slug}`}
        className={buttonVariants({ variant: 'ghost', className: 'mt-6 w-full' })}
      >
        <ArrowLeftIcon />
        Voltar para a vaquinha
      </Link>
    </div>
  )
}
