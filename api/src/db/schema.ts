import { sql } from 'drizzle-orm'
import { check, index, integer, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'

export const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
}

export const userSchema = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 80 }).notNull(),
  email: varchar('email', { length: 100 }).notNull().unique('users_email_unique'),
  passwordHash: text('password_hash').notNull(),
  ...timestamps,
})

export const sessionSchema = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => userSchema.id, { onDelete: 'cascade' }),
  refreshTokenHash: text('refresh_token_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  userAgent: varchar('user_agent', { length: 255 }),
  ...timestamps,
})

export const campaignSchema = pgTable(
  'campaigns',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => userSchema.id, { onDelete: 'cascade' }),
    slug: varchar('slug', { length: 120 }).notNull().unique('campaigns_slug_unique'),
    title: varchar('title', { length: 120 }).notNull(),
    description: varchar('description', { length: 2000 }).notNull(),
    goalCents: integer('goal_cents').notNull(),
    ...timestamps,
  },
  (table) => [
    index('campaigns_owner_idx').on(table.ownerId),
    check('campaigns_goal_positive', sql`${table.goalCents} > 0`),
  ],
)

export const donationStatuses = [
  'pending',
  'approved',
  'declined',
  'failed',
  'cancelled',
  'refunded',
  'expired',
] as const

export type DonationStatus = (typeof donationStatuses)[number]

export const donationSchema = pgTable(
  'donations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaignSchema.id, { onDelete: 'cascade' }),
    donorName: varchar('donor_name', { length: 80 }).notNull(),
    donorEmail: varchar('donor_email', { length: 100 }).notNull(),
    message: varchar('message', { length: 280 }),
    amountCents: integer('amount_cents').notNull(),
    method: varchar('method', { length: 10 }).$type<'pix'>().notNull().default('pix'),
    status: varchar('status', { length: 12 }).$type<DonationStatus>().notNull().default('pending'),
    gatewayId: varchar('gateway_id', { length: 64 })
      .notNull()
      .unique('donations_gateway_id_unique'),
    pixCode: text('pix_code'),
    ...timestamps,
  },
  (table) => [
    index('donations_campaign_idx').on(table.campaignId, table.createdAt),
    check('donations_amount_positive', sql`${table.amountCents} > 0`),
  ],
)
