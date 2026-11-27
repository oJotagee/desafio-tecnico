import { createHmac, timingSafeEqual } from 'node:crypto'

import { env } from '../../config/env'
import { BadRequestError, ServiceUnavailableError, UnauthorizedError } from '../../shared/errors'
import { webhookEvent } from './donations.dto'

export function signWebhook(rawBody: Buffer | string, secret: string) {
  return createHmac('sha256', secret).update(rawBody).digest('hex')
}

// The sandbox docs don't define a signature, so we use our own: hex HMAC-SHA256 of the raw body.
export function verifyWebhook(rawBody: Buffer, signature: string | string[] | undefined) {
  const secret = env.JUNTOSEFAZ_WEBHOOK_SECRET

  if (!secret) throw new ServiceUnavailableError('Webhook not configured')

  const received = Buffer.from(Array.isArray(signature) ? (signature[0] ?? '') : (signature ?? ''))

  const expected = Buffer.from(signWebhook(rawBody, secret))

  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    throw new UnauthorizedError('Invalid webhook signature')
  }

  let body: unknown

  try {
    body = JSON.parse(rawBody.toString('utf8'))
  } catch {
    throw new BadRequestError('Invalid webhook payload')
  }

  const parsed = webhookEvent.safeParse(body)

  if (!parsed.success) throw new BadRequestError('Invalid webhook payload')

  return parsed.data
}
