import { z } from 'zod'

import { donationStatuses } from '../../db/schema'
import { sandboxActions } from './juntosefaz.client'

export const MIN_DONATION_CENTS = 100

export const MAX_DONATION_CENTS = 5_000_000

export const createDonationBody = z.object({
  campaignId: z.uuid(),
  donorName: z.string().trim().min(2).max(80),
  donorEmail: z.string().trim().toLowerCase().pipe(z.email().max(100)),
  message: z
    .string()
    .trim()
    .max(280)
    .transform((value) => value || null)
    .nullish(),
  amountCents: z.number().int().min(MIN_DONATION_CENTS).max(MAX_DONATION_CENTS),
})

export const idParams = z.object({ id: z.uuid() })

export const simulateBody = z.object({ action: z.enum(sandboxActions) })

export const listDonationsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(donationStatuses).optional(),
  campaignId: z.uuid().optional(),
})

const status = z.enum(donationStatuses)

export const donationResponse = z.object({
  id: z.uuid(),
  campaign: z.object({ id: z.uuid(), slug: z.string(), title: z.string() }),
  donorName: z.string(),
  message: z.string().nullable(),
  amountCents: z.number().int(),
  method: z.literal('pix'),
  status,
  pixCode: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
})

export const donationHistoryItem = donationResponse.omit({ pixCode: true }).extend({
  donorEmail: z.string(),
  gatewayId: z.string(),
})

export const donationListResponse = z.object({
  items: z.array(donationHistoryItem),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
})

export const webhookEvent = z.object({
  id: z.string().min(1).max(64),
  status: z.string().min(1).max(20),
})

export type CreateDonationBody = z.infer<typeof createDonationBody>

export type DonationResponse = z.infer<typeof donationResponse>

export type DonationHistoryItem = z.infer<typeof donationHistoryItem>
