import { z } from 'zod'

import { env } from '../../config/env'
import type { DonationStatus } from '../../db/schema'
import { BadGatewayError, BadRequestError, ServiceUnavailableError } from '../../shared/errors'

const TIMEOUT_MS = 10_000

const payment = z.object({
  id: z.string().min(1).max(64),
  status: z.string(),
  pix_code: z.string().nullish(),
})

export type GatewayPayment = { id: string; status: DonationStatus; pixCode: string | null }

export const sandboxActions = ['approve', 'decline', 'cancel', 'expire', 'refund'] as const

export type SandboxAction = (typeof sandboxActions)[number]

// The gateway answers with more names than we store; same meaning, one name.
const STATUS_MAP: Record<string, DonationStatus> = {
  pending: 'pending',
  approved: 'approved',
  captured: 'approved',
  confirmed: 'approved',
  declined: 'declined',
  failed: 'failed',
  cancelled: 'cancelled',
  refunded: 'refunded',
  expired: 'expired',
}

export function toDonationStatus(status: string): DonationStatus {
  return STATUS_MAP[status] ?? 'pending'
}

function unavailable() {
  return new ServiceUnavailableError('Payment gateway unavailable')
}

async function request(path: string, init: RequestInit = {}): Promise<GatewayPayment> {
  if (!env.JUNTOSEFAZ_TOKEN) throw unavailable()

  let response: Response

  try {
    response = await fetch(`${env.JUNTOSEFAZ_API_URL}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${env.JUNTOSEFAZ_TOKEN}`,
        'content-type': 'application/json',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    throw unavailable()
  }

  const body = await response.json().catch(() => null)

  if (response.status === 422) throw new BadRequestError('Invalid amount for the payment gateway')

  if (response.status === 401 || response.status === 429 || response.status >= 500) {
    console.error('Juntos Se Faz request failed', path, response.status)

    throw unavailable()
  }

  const parsed = payment.safeParse(body)

  if (!response.ok || !parsed.success) {
    console.error('Juntos Se Faz unexpected response', path, response.status)

    throw new BadGatewayError('Unexpected response from the payment gateway')
  }

  return {
    id: parsed.data.id,
    status: toDonationStatus(parsed.data.status),
    pixCode: parsed.data.pix_code ?? null,
  }
}

export const juntosEFaz = {
  createPixPayment(input: { amountCents: number; reference: string; description: string }) {
    return request('/payments', {
      method: 'POST',
      body: JSON.stringify({
        amount: input.amountCents / 100,
        currency: 'BRL',
        method: 'pix',
        reference: input.reference,
        description: input.description,
      }),
    })
  },

  runSandboxAction(gatewayId: string, action: SandboxAction) {
    return request(`/payments/${encodeURIComponent(gatewayId)}/${action}`, { method: 'POST' })
  },
}
