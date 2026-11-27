import { spyOn } from 'bun:test'
import { randomUUID } from 'node:crypto'

import type { DonationStatus } from '../../../src/db/schema'
import { authRepository } from '../../../src/modules/auth/auth.repository'
import {
  type CampaignRow,
  campaignsRepository,
} from '../../../src/modules/campaigns/campaigns.repository'
import {
  type DonationRow,
  donationsRepository,
} from '../../../src/modules/donations/donations.repository'
import { type UserRow, usersRepository } from '../../../src/modules/users/users.repository'

export type Session = {
  id: string
  userId: string
  refreshTokenHash: string
  expiresAt: Date
  revokedAt: Date | null
  userAgent: string | null
}

function uniqueViolation(constraint: string) {
  return new Error('duplicate key', { cause: { code: '23505', constraint } })
}

export function useInMemoryRepositories() {
  const store = {
    users: [] as UserRow[],
    sessions: [] as Session[],
    campaigns: [] as CampaignRow[],
    donations: [] as DonationRow[],
  }

  spyOn(usersRepository, 'create').mockImplementation(async (data) => {
    if (store.users.some((user) => user.email === data.email)) {
      throw uniqueViolation('users_email_unique')
    }

    const now = new Date()

    const user = { id: randomUUID(), createdAt: now, updatedAt: now, ...data }

    store.users.push(user)

    return user
  })

  spyOn(usersRepository, 'findByEmail').mockImplementation(async (email) =>
    store.users.find((user) => user.email === email),
  )

  spyOn(usersRepository, 'findById').mockImplementation(async (id) =>
    store.users.find((user) => user.id === id),
  )

  spyOn(authRepository, 'createSession').mockImplementation(async (data) => {
    store.sessions.push({ revokedAt: null, userAgent: null, ...data })
  })

  spyOn(authRepository, 'findSessionById').mockImplementation(
    async (id) => store.sessions.find((session) => session.id === id) as never,
  )

  spyOn(authRepository, 'rotateSessionToken').mockImplementation(async (id, hash, expiresAt) => {
    const session = store.sessions.find((item) => item.id === id && !item.revokedAt)

    if (session) Object.assign(session, { refreshTokenHash: hash, expiresAt })
  })

  spyOn(authRepository, 'revokeSession').mockImplementation(async (id) => {
    const session = store.sessions.find((item) => item.id === id && !item.revokedAt)

    if (session) session.revokedAt = new Date()
  })

  function campaignItem(campaign: CampaignRow) {
    const approved = store.donations.filter(
      (donation) => donation.campaignId === campaign.id && donation.status === 'approved',
    )

    const { ownerId, updatedAt, ...rest } = campaign

    return {
      ...rest,
      raisedCents: approved.reduce((sum, donation) => sum + donation.amountCents, 0),
      donationsCount: approved.length,
      ownerName: store.users.find((user) => user.id === ownerId)?.name ?? '',
    }
  }

  spyOn(campaignsRepository, 'create').mockImplementation(async (data) => {
    const now = new Date()

    const campaign = { id: randomUUID(), createdAt: now, updatedAt: now, ...data } as CampaignRow

    store.campaigns.push(campaign)

    return campaign
  })

  spyOn(campaignsRepository, 'findRowById').mockImplementation(async (id) =>
    store.campaigns.find((campaign) => campaign.id === id),
  )

  spyOn(campaignsRepository, 'list').mockImplementation(async ({ ownerId, limit, offset }) => {
    const campaigns = store.campaigns
      .filter((campaign) => !ownerId || campaign.ownerId === ownerId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

    return {
      items: campaigns.slice(offset, offset + limit).map(campaignItem),
      total: campaigns.length,
    }
  })

  spyOn(campaignsRepository, 'findBySlug').mockImplementation(async (slug) => {
    const campaign = store.campaigns.find((item) => item.slug === slug)

    if (!campaign) return undefined

    return {
      ...campaignItem(campaign),
      recentDonations: store.donations
        .filter((donation) => donation.campaignId === campaign.id && donation.status === 'approved')
        .map(({ id, donorName, amountCents, message, createdAt }) => ({
          id,
          donorName,
          amountCents,
          message,
          createdAt,
        })),
    }
  })

  function donationView(donation: DonationRow) {
    const campaign = store.campaigns.find((item) => item.id === donation.campaignId)

    return {
      ...donation,
      campaign: {
        id: donation.campaignId,
        slug: campaign?.slug ?? '',
        title: campaign?.title ?? '',
      },
    }
  }

  spyOn(donationsRepository, 'create').mockImplementation(async (data) => {
    const now = new Date()

    store.donations.push({
      message: null,
      method: 'pix',
      status: 'pending',
      pixCode: null,
      createdAt: now,
      updatedAt: now,
      ...data,
    } as DonationRow)
  })

  spyOn(donationsRepository, 'findRowById').mockImplementation(async (id) =>
    store.donations.find((donation) => donation.id === id),
  )

  spyOn(donationsRepository, 'findRowByGatewayId').mockImplementation(async (gatewayId) =>
    store.donations.find((donation) => donation.gatewayId === gatewayId),
  )

  spyOn(donationsRepository, 'findById').mockImplementation(async (id) => {
    const donation = store.donations.find((item) => item.id === id)

    return donation && donationView(donation)
  })

  spyOn(donationsRepository, 'updateStatus').mockImplementation(
    async (id, from: DonationStatus, to: DonationStatus) => {
      const donation = store.donations.find((item) => item.id === id && item.status === from)

      if (!donation) return false

      donation.status = to

      donation.updatedAt = new Date()

      return true
    },
  )

  spyOn(donationsRepository, 'listForOwner').mockImplementation(
    async ({ ownerId, status, campaignId, limit, offset }) => {
      const owned = new Set(
        store.campaigns.filter((item) => item.ownerId === ownerId).map((item) => item.id),
      )

      const donations = store.donations
        .filter((donation) => owned.has(donation.campaignId))
        .filter((donation) => !status || donation.status === status)
        .filter((donation) => !campaignId || donation.campaignId === campaignId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

      return {
        items: donations.slice(offset, offset + limit).map(donationView),
        total: donations.length,
      }
    },
  )

  return store
}

export type Store = ReturnType<typeof useInMemoryRepositories>
