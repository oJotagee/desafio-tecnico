import { and, count, desc, eq } from 'drizzle-orm'

import { db } from '../../db'
import { campaignSchema, type DonationStatus, donationSchema } from '../../db/schema'
import type { DonationHistoryItem, DonationResponse } from './donations.dto'

type NewDonation = typeof donationSchema.$inferInsert & { id: string }

export type DonationRow = typeof donationSchema.$inferSelect

const columns = {
  id: donationSchema.id,
  campaign: { id: campaignSchema.id, slug: campaignSchema.slug, title: campaignSchema.title },
  donorName: donationSchema.donorName,
  donorEmail: donationSchema.donorEmail,
  message: donationSchema.message,
  amountCents: donationSchema.amountCents,
  method: donationSchema.method,
  status: donationSchema.status,
  pixCode: donationSchema.pixCode,
  gatewayId: donationSchema.gatewayId,
  createdAt: donationSchema.createdAt,
  updatedAt: donationSchema.updatedAt,
}

function selectDonations() {
  return db
    .select(columns)
    .from(donationSchema)
    .innerJoin(campaignSchema, eq(campaignSchema.id, donationSchema.campaignId))
    .$dynamic()
}

export const donationsRepository = {
  async create(data: NewDonation) {
    await db.insert(donationSchema).values(data)
  },

  async findRowById(id: string): Promise<DonationRow | undefined> {
    const [row] = await db.select().from(donationSchema).where(eq(donationSchema.id, id)).limit(1)

    return row
  },

  async findRowByGatewayId(gatewayId: string): Promise<DonationRow | undefined> {
    const [row] = await db
      .select()
      .from(donationSchema)
      .where(eq(donationSchema.gatewayId, gatewayId))
      .limit(1)

    return row
  },

  async findById(id: string): Promise<DonationResponse | undefined> {
    const [row] = await selectDonations().where(eq(donationSchema.id, id)).limit(1)

    return row
  },

  // Conditional on the current status so two concurrent updates can't both win.
  async updateStatus(id: string, from: DonationStatus, to: DonationStatus) {
    const rows = await db
      .update(donationSchema)
      .set({ status: to })
      .where(and(eq(donationSchema.id, id), eq(donationSchema.status, from)))
      .returning({ id: donationSchema.id })

    return rows.length > 0
  },

  async listForOwner({
    ownerId,
    status,
    campaignId,
    limit,
    offset,
  }: {
    ownerId: string
    status?: DonationStatus
    campaignId?: string
    limit: number
    offset: number
  }): Promise<{ items: DonationHistoryItem[]; total: number }> {
    const where = and(
      eq(campaignSchema.ownerId, ownerId),
      status ? eq(donationSchema.status, status) : undefined,
      campaignId ? eq(donationSchema.campaignId, campaignId) : undefined,
    )

    const [items, [totalRow]] = await Promise.all([
      selectDonations()
        .where(where)
        .orderBy(desc(donationSchema.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ total: count() })
        .from(donationSchema)
        .innerJoin(campaignSchema, eq(campaignSchema.id, donationSchema.campaignId))
        .where(where),
    ])

    return { items, total: totalRow?.total ?? 0 }
  },
}
