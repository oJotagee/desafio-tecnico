import { and, count, desc, eq, sql } from 'drizzle-orm'

import { db } from '../../db'
import { campaignSchema, donationSchema, userSchema } from '../../db/schema'
import type { CampaignDetail, CampaignItem } from './campaigns.dto'

type NewCampaign = typeof campaignSchema.$inferInsert

export type CampaignRow = typeof campaignSchema.$inferSelect

const approved = and(
  eq(donationSchema.campaignId, campaignSchema.id),
  eq(donationSchema.status, 'approved'),
)

const itemColumns = {
  id: campaignSchema.id,
  slug: campaignSchema.slug,
  title: campaignSchema.title,
  description: campaignSchema.description,
  goalCents: campaignSchema.goalCents,
  raisedCents: sql<number>`coalesce(sum(${donationSchema.amountCents}), 0)::int`,
  donationsCount: sql<number>`count(${donationSchema.id})::int`,
  ownerName: userSchema.name,
  createdAt: campaignSchema.createdAt,
}

function selectItems() {
  return db
    .select(itemColumns)
    .from(campaignSchema)
    .innerJoin(userSchema, eq(userSchema.id, campaignSchema.ownerId))
    .leftJoin(donationSchema, approved)
    .groupBy(campaignSchema.id, userSchema.name)
    .$dynamic()
}

export const campaignsRepository = {
  async create(data: NewCampaign): Promise<CampaignRow> {
    const [campaign] = await db.insert(campaignSchema).values(data).returning()

    return campaign as CampaignRow
  },

  async findRowById(id: string): Promise<CampaignRow | undefined> {
    const [campaign] = await db
      .select()
      .from(campaignSchema)
      .where(eq(campaignSchema.id, id))
      .limit(1)

    return campaign
  },

  async list({
    ownerId,
    limit,
    offset,
  }: {
    ownerId?: string
    limit: number
    offset: number
  }): Promise<{ items: CampaignItem[]; total: number }> {
    const where = ownerId ? eq(campaignSchema.ownerId, ownerId) : undefined

    const [items, [totalRow]] = await Promise.all([
      selectItems()
        .where(where)
        .orderBy(desc(campaignSchema.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ total: count() }).from(campaignSchema).where(where),
    ])

    return { items, total: totalRow?.total ?? 0 }
  },

  async findBySlug(slug: string): Promise<CampaignDetail | undefined> {
    const [campaign] = await selectItems().where(eq(campaignSchema.slug, slug)).limit(1)

    if (!campaign) return undefined

    const recentDonations = await db
      .select({
        id: donationSchema.id,
        donorName: donationSchema.donorName,
        amountCents: donationSchema.amountCents,
        message: donationSchema.message,
        createdAt: donationSchema.createdAt,
      })
      .from(donationSchema)
      .where(and(eq(donationSchema.campaignId, campaign.id), eq(donationSchema.status, 'approved')))
      .orderBy(desc(donationSchema.createdAt))
      .limit(10)

    return { ...campaign, recentDonations }
  },
}
