import { randomBytes } from 'node:crypto'

import { NotFoundError } from '../../shared/errors'
import { slugify } from '../../shared/slug'
import type { CreateCampaignBody } from './campaigns.dto'
import { campaignsRepository } from './campaigns.repository'

// Random suffix keeps slugs unique without a lookup; titles repeat a lot ("ajude o fulano").
function campaignSlug(title: string) {
  return `${slugify(title) || 'vaquinha'}-${randomBytes(3).toString('hex')}`
}

export const campaignsService = {
  async create(ownerId: string, data: CreateCampaignBody) {
    const campaign = await campaignsRepository.create({
      ...data,
      ownerId,
      slug: campaignSlug(data.title),
    })

    return this.getBySlug(campaign.slug)
  },

  async list(page: number, limit: number, ownerId?: string) {
    const { items, total } = await campaignsRepository.list({
      ownerId,
      limit,
      offset: (page - 1) * limit,
    })

    return { items, total, page, limit }
  },

  async getBySlug(slug: string) {
    const campaign = await campaignsRepository.findBySlug(slug)

    if (!campaign) throw new NotFoundError('Campaign not found')

    return campaign
  },
}
