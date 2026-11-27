'use server'

import { api } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/api-error'
import { authHeaders } from '@/lib/get-access-token'
import {
  type ActionResult,
  type Campaign,
  type DonationHistoryItem,
  type DonationStatus,
  donationStatuses,
  type Paginated,
} from '@/lib/types'

export async function getMyCampaigns() {
  const { data } = await api.get<Paginated<Campaign>>('/campaigns/mine', {
    params: { limit: 50 },
    headers: await authHeaders(),
  })

  return data
}

export async function getDonationHistory(
  page: number,
  status: DonationStatus | 'all',
  campaignId?: string,
): Promise<ActionResult<Paginated<DonationHistoryItem>>> {
  const params = {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: 20,
    status: donationStatuses.includes(status as DonationStatus) ? status : undefined,
    campaignId,
  }

  try {
    const { data } = await api.get<Paginated<DonationHistoryItem>>('/donations', {
      params,
      headers: await authHeaders(),
    })

    return { data }
  } catch (error) {
    return { error: getApiErrorMessage(error, 'Não foi possível carregar as doações.') }
  }
}
