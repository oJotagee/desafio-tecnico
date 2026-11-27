import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'

import {
  campaignDetail,
  campaignListResponse,
  createCampaignBody,
  listCampaignsQuery,
  slugParams,
} from './campaigns.dto'
import { campaignsService } from './campaigns.service'

export const campaignsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '',
    {
      schema: {
        tags: ['Campaigns'],
        summary: 'List campaigns',
        description: 'Newest first. raisedCents only counts approved donations.',
        querystring: listCampaignsQuery,
        response: { 200: campaignListResponse },
      },
    },
    async (request) => {
      return campaignsService.list(request.query.page, request.query.limit)
    },
  )

  app.get(
    '/mine',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Campaigns'],
        summary: 'List the campaigns of the authenticated user',
        security: [{ bearerAuth: [] }],
        querystring: listCampaignsQuery,
        response: { 200: campaignListResponse },
      },
    },
    async (request) => {
      return campaignsService.list(request.query.page, request.query.limit, request.user.sub)
    },
  )

  app.get(
    '/:slug',
    {
      schema: {
        tags: ['Campaigns'],
        summary: 'Get a campaign with its last approved donations',
        params: slugParams,
        response: { 200: campaignDetail },
      },
    },
    async (request) => {
      return campaignsService.getBySlug(request.params.slug)
    },
  )

  app.post(
    '',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Campaigns'],
        summary: 'Create a campaign',
        description: 'goalCents is in centavos (R$ 10,00 = 1000). The slug comes from the title.',
        security: [{ bearerAuth: [] }],
        body: createCampaignBody,
        response: { 201: campaignDetail },
      },
    },
    async (request, reply) => {
      const campaign = await campaignsService.create(request.user.sub, request.body)

      return reply.status(201).send(campaign)
    },
  )
}
