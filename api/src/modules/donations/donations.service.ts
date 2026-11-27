import { randomUUID } from 'node:crypto'

import type { DonationStatus } from '../../db/schema'
import { ConflictError, NotFoundError } from '../../shared/errors'
import { campaignsRepository } from '../campaigns/campaigns.repository'
import type { CreateDonationBody } from './donations.dto'
import { type DonationRow, donationsRepository } from './donations.repository'
import { juntosEFaz, type SandboxAction, toDonationStatus } from './juntosefaz.client'

// Only pending donations move to a final status; an approved one can still be refunded.
const TRANSITIONS: Record<DonationStatus, DonationStatus[]> = {
  pending: ['approved', 'declined', 'failed', 'cancelled', 'expired'],
  approved: ['refunded'],
  declined: [],
  failed: [],
  cancelled: [],
  refunded: [],
  expired: [],
}

const ACTION_TARGET: Record<SandboxAction, DonationStatus> = {
  approve: 'approved',
  decline: 'declined',
  cancel: 'cancelled',
  expire: 'expired',
  refund: 'refunded',
}

export function canTransition(from: DonationStatus, to: DonationStatus) {
  return TRANSITIONS[from].includes(to)
}

async function applyStatus(donation: DonationRow, status: DonationStatus) {
  if (donation.status === status || !canTransition(donation.status, status)) return false

  return donationsRepository.updateStatus(donation.id, donation.status, status)
}

export const donationsService = {
  async create(data: CreateDonationBody) {
    const campaign = await campaignsRepository.findRowById(data.campaignId)

    if (!campaign) throw new NotFoundError('Campaign not found')

    const id = randomUUID()

    const payment = await juntosEFaz.createPixPayment({
      amountCents: data.amountCents,
      reference: id,
      description: `Doação para ${campaign.title}`.slice(0, 140),
    })

    await donationsRepository.create({
      id,
      campaignId: campaign.id,
      donorName: data.donorName,
      donorEmail: data.donorEmail,
      message: data.message ?? null,
      amountCents: data.amountCents,
      status: payment.status,
      gatewayId: payment.id,
      pixCode: payment.pixCode,
    })

    return this.get(id)
  },

  async get(id: string) {
    const donation = await donationsRepository.findById(id)

    if (!donation) throw new NotFoundError('Donation not found')

    return donation
  },

  async simulate(id: string, action: SandboxAction) {
    const donation = await donationsRepository.findRowById(id)

    if (!donation) throw new NotFoundError('Donation not found')

    const target = ACTION_TARGET[action]

    if (!canTransition(donation.status, target)) {
      throw new ConflictError(`A ${donation.status} donation cannot be changed to ${target}`)
    }

    const payment = await juntosEFaz.runSandboxAction(donation.gatewayId, action)

    await applyStatus(donation, payment.status)

    return this.get(id)
  },

  async listForOwner(
    ownerId: string,
    {
      page,
      limit,
      status,
      campaignId,
    }: { page: number; limit: number; status?: DonationStatus; campaignId?: string },
  ) {
    const { items, total } = await donationsRepository.listForOwner({
      ownerId,
      status,
      campaignId,
      limit,
      offset: (page - 1) * limit,
    })

    return { items, total, page, limit }
  },

  async handleWebhook(event: { id: string; status: string }) {
    const donation = await donationsRepository.findRowByGatewayId(event.id)

    if (!donation) return false

    return applyStatus(donation, toDonationStatus(event.status))
  },
}
