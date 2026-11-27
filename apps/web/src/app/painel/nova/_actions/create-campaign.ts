'use server'

import { api } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/api-error'
import { authHeaders } from '@/lib/get-access-token'
import type { ActionResult, CampaignDetail } from '@/lib/types'
import { type CampaignFormInput, campaignSchema } from '../_components/schemas'

export async function createCampaign(
  input: CampaignFormInput,
): Promise<ActionResult<CampaignDetail>> {
  const data = campaignSchema.safeParse(input)

  if (!data.success) return { error: 'Confira os dados da vaquinha.' }

  const { goal, ...campaign } = data.data

  try {
    const response = await api.post<CampaignDetail>(
      '/campaigns',
      { ...campaign, goalCents: goal },
      { headers: await authHeaders() },
    )

    return { data: response.data }
  } catch (error) {
    return { error: getApiErrorMessage(error, 'Não foi possível criar a vaquinha.') }
  }
}
