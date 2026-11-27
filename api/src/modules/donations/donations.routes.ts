import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'

import { donationRateLimit } from '../../plugins/security'
import {
  createDonationBody,
  donationListResponse,
  donationResponse,
  idParams,
  listDonationsQuery,
  simulateBody,
} from './donations.dto'
import { donationsService } from './donations.service'
import { verifyWebhook } from './donations.webhook'

export const donationsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '',
    {
      config: { rateLimit: donationRateLimit.create },
      schema: {
        tags: ['Donations'],
        summary: 'Start a PIX donation',
        description:
          'Creates the payment on Juntos Se Faz and stores it. amountCents is in centavos. Returns the PIX code (simulated in the sandbox).',
        body: createDonationBody,
        response: { 201: donationResponse },
      },
    },
    async (request, reply) => {
      const donation = await donationsService.create(request.body)

      return reply.status(201).send(donation)
    },
  )

  app.get(
    '/:id',
    {
      schema: {
        tags: ['Donations'],
        summary: 'Get the status of a donation',
        description:
          'Read from our database, which the sandbox actions and the webhook keep updated.',
        params: idParams,
        response: { 200: donationResponse },
      },
    },
    async (request) => {
      return donationsService.get(request.params.id)
    },
  )

  app.post(
    '/:id/simulate',
    {
      config: { rateLimit: donationRateLimit.simulate },
      schema: {
        tags: ['Donations'],
        summary: 'Simulate the payer action in the sandbox',
        description:
          'Calls POST /payments/:id/{action} on the gateway (the sandbox PIX code cannot be paid) and saves the new status. 409 when the current status does not allow it.',
        params: idParams,
        body: simulateBody,
        response: { 200: donationResponse },
      },
    },
    async (request) => {
      return donationsService.simulate(request.params.id, request.body.action)
    },
  )

  app.get(
    '',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Donations'],
        summary: 'Donation history of the campaigns of the authenticated user',
        security: [{ bearerAuth: [] }],
        querystring: listDonationsQuery,
        response: { 200: donationListResponse },
      },
    },
    async (request) => {
      return donationsService.listForOwner(request.user.sub, request.query)
    },
  )
}

export const webhookRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addContentTypeParser('application/json', { parseAs: 'buffer' }, (_request, body, done) =>
    done(null, body),
  )

  app.post(
    '/juntosefaz',
    {
      schema: {
        tags: ['Webhooks'],
        summary: 'Receive payment status updates',
        description:
          'Body { id, status } where id is the gateway payment id. Header x-signature = hex HMAC-SHA256 of the raw body with JUNTOSEFAZ_WEBHOOK_SECRET. Repeated or out-of-order events are ignored.',
        response: { 200: z.object({ received: z.literal(true), applied: z.boolean() }) },
      },
    },
    async (request) => {
      const event = verifyWebhook(request.body as Buffer, request.headers['x-signature'])

      const applied = await donationsService.handleWebhook(event)

      return { received: true as const, applied }
    },
  )
}
