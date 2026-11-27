import { z } from 'zod'

export const MIN_GOAL_CENTS = 1_000

export const MAX_GOAL_CENTS = 100_000_000

export const createCampaignBody = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(2000),
  goalCents: z.number().int().min(MIN_GOAL_CENTS).max(MAX_GOAL_CENTS),
})

export const listCampaignsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
})

export const slugParams = z.object({ slug: z.string().min(1).max(120) })

export const campaignItem = z.object({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  goalCents: z.number().int(),
  raisedCents: z.number().int(),
  donationsCount: z.number().int(),
  ownerName: z.string(),
  createdAt: z.date(),
})

export const campaignDetail = campaignItem.extend({
  recentDonations: z.array(
    z.object({
      id: z.uuid(),
      donorName: z.string(),
      amountCents: z.number().int(),
      message: z.string().nullable(),
      createdAt: z.date(),
    }),
  ),
})

export const campaignListResponse = z.object({
  items: z.array(campaignItem),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
})

export type CreateCampaignBody = z.infer<typeof createCampaignBody>

export type CampaignItem = z.infer<typeof campaignItem>

export type CampaignDetail = z.infer<typeof campaignDetail>
