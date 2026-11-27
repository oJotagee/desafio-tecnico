import { isAxiosError } from 'axios'

import { api } from '@/lib/api'
import type { Campaign, CampaignDetail, Paginated } from '@/lib/types'

export async function getCampaigns(page = 1) {
  const { data } = await api.get<Paginated<Campaign>>('/campaigns', { params: { page, limit: 12 } })

  return data
}

export async function getCampaign(slug: string): Promise<CampaignDetail | null> {
  try {
    const { data } = await api.get<CampaignDetail>(`/campaigns/${encodeURIComponent(slug)}`)

    return data
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null

    throw error
  }
}
