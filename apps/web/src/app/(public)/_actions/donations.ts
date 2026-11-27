'use server'

import { z } from 'zod'

import { api } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/api-error'
import type { ActionResult, Donation, SandboxAction } from '@/lib/types'
import { donationSchema } from '../vaquinhas/[slug]/_components/schemas'

const id = z.uuid()

export async function createDonation(
  campaignId: string,
  input: z.input<typeof donationSchema>,
): Promise<ActionResult<Donation>> {
  const data = donationSchema.safeParse(input)

  if (!id.safeParse(campaignId).success || !data.success) {
    return { error: 'Confira os dados da doação.' }
  }

  const { amount, message, ...donor } = data.data

  try {
    const response = await api.post<Donation>('/donations', {
      campaignId,
      ...donor,
      amountCents: amount,
      message: message || null,
    })

    return { data: response.data }
  } catch (error) {
    return {
      error: getApiErrorMessage(error, 'Não foi possível iniciar a doação.', {
        404: 'Essa vaquinha não existe mais.',
      }),
    }
  }
}

export async function getDonation(donationId: string): Promise<ActionResult<Donation>> {
  if (!id.safeParse(donationId).success) return { error: 'Doação não encontrada.' }

  try {
    const response = await api.get<Donation>(`/donations/${donationId}`)

    return { data: response.data }
  } catch (error) {
    return {
      error: getApiErrorMessage(error, 'Não foi possível consultar a doação.', {
        404: 'Doação não encontrada.',
      }),
    }
  }
}

const actions = z.enum(['approve', 'decline', 'cancel', 'expire', 'refund'])

export async function simulateDonation(
  donationId: string,
  action: SandboxAction,
): Promise<ActionResult<Donation>> {
  if (!id.safeParse(donationId).success || !actions.safeParse(action).success) {
    return { error: 'Ação inválida.' }
  }

  try {
    const response = await api.post<Donation>(`/donations/${donationId}/simulate`, { action })

    return { data: response.data }
  } catch (error) {
    return {
      error: getApiErrorMessage(error, 'Não foi possível atualizar o pagamento.', {
        409: 'O status atual desse pagamento não permite essa ação.',
      }),
    }
  }
}
