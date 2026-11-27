import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'

import { signWebhook } from '../../../../src/modules/donations/donations.webhook'
import { createTestApp, mockGateway, signIn } from '../../support/app'
import { type Store, useInMemoryRepositories } from '../../support/memory-repositories'

const WEBHOOK_SECRET = process.env.JUNTOSEFAZ_WEBHOOK_SECRET as string

describe('donations routes', () => {
  let store: Store

  let app: Awaited<ReturnType<typeof createTestApp>>

  let owner: ReturnType<typeof signIn>

  let campaignId: string

  beforeEach(async () => {
    store = useInMemoryRepositories()

    app = await createTestApp()

    owner = signIn(app, store, 'Ana')

    const created = await app.inject({
      method: 'POST',
      url: '/campaigns',
      headers: owner.headers,
      payload: {
        title: 'Cirurgia do Totó',
        description: 'Ajude o Totó a operar a pata.',
        goalCents: 100_000,
      },
    })

    campaignId = created.json().id
  })

  afterEach(async () => {
    await app.close()

    mock.restore()
  })

  function donate(payload: Record<string, unknown> = {}) {
    return app.inject({
      method: 'POST',
      url: '/donations',
      payload: {
        campaignId,
        donorName: 'João',
        donorEmail: 'JOAO@example.com',
        message: 'Força, Totó!',
        amountCents: 5_000,
        ...payload,
      },
    })
  }

  function simulate(id: string, action: string) {
    return app.inject({
      method: 'POST',
      url: `/donations/${id}/simulate`,
      payload: { action },
    })
  }

  it('POST /donations creates a PIX payment on the gateway and stores it as pending', async () => {
    const calls = mockGateway()

    const response = await donate()

    expect(response.statusCode).toBe(201)

    const donation = response.json()

    expect(donation).toMatchObject({
      status: 'pending',
      amountCents: 5_000,
      method: 'pix',
      campaign: { id: campaignId, title: 'Cirurgia do Totó' },
    })

    expect(donation.pixCode).toStartWith('SIMULATED_PIX_NOT_PAYABLE_')

    expect(donation.donorEmail).toBeUndefined()

    expect(calls[0]?.url).toBe('https://gateway.test/api/v1/payments')

    expect(new Headers(calls[0]?.init.headers).get('authorization')).toBe('Bearer test-token')

    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
      amount: 50,
      currency: 'BRL',
      method: 'pix',
      reference: donation.id,
      description: 'Doação para Cirurgia do Totó',
    })

    expect(store.donations[0]?.donorEmail).toBe('joao@example.com')
  })

  it('POST /donations validates the body before calling the gateway', async () => {
    const calls = mockGateway()

    const response = await donate({ amountCents: 50, donorEmail: 'nope' })

    expect(response.statusCode).toBe(400)

    expect(calls).toHaveLength(0)
  })

  it('POST /donations returns 404 for an unknown campaign', async () => {
    mockGateway()

    const response = await donate({ campaignId: crypto.randomUUID() })

    expect(response.statusCode).toBe(404)
  })

  it('POST /donations returns 503 and stores nothing when the gateway rejects the token', async () => {
    mockGateway(() => ({ status: 401, body: { error: 'invalid_token' } }))

    const response = await donate()

    expect(response.statusCode).toBe(503)

    expect(response.json()).toEqual({ message: 'Payment gateway unavailable' })

    expect(store.donations).toHaveLength(0)
  })

  it('POST /donations returns 502 when the gateway answers something unexpected', async () => {
    mockGateway(() => ({ status: 201, body: { ok: true } }))

    expect((await donate()).statusCode).toBe(502)
  })

  it('approving in the sandbox updates the status and the campaign total', async () => {
    const calls = mockGateway()

    const { id } = (await donate()).json()

    const response = await simulate(id, 'approve')

    expect(response.statusCode).toBe(200)

    expect(response.json().status).toBe('approved')

    expect(calls[1]?.url).toBe(
      `https://gateway.test/api/v1/payments/${store.donations[0]?.gatewayId}/approve`,
    )

    const status = await app.inject({ method: 'GET', url: `/donations/${id}` })

    expect(status.json().status).toBe('approved')

    const campaign = await app.inject({
      method: 'GET',
      url: `/campaigns/${store.campaigns[0]?.slug}`,
    })

    expect(campaign.json()).toMatchObject({ raisedCents: 5_000, donationsCount: 1 })
  })

  it('a final status cannot change again, except approved to refunded', async () => {
    const calls = mockGateway()

    const { id } = (await donate()).json()

    await simulate(id, 'decline')

    const conflict = await simulate(id, 'approve')

    expect(conflict.statusCode).toBe(409)

    expect(calls).toHaveLength(2)

    const second = (await donate()).json()

    await simulate(second.id, 'approve')

    expect((await simulate(second.id, 'refund')).json().status).toBe('refunded')
  })

  it('GET /donations/:id returns 404 for an unknown id and 400 for a bad one', async () => {
    const unknown = await app.inject({ method: 'GET', url: `/donations/${crypto.randomUUID()}` })

    const bad = await app.inject({ method: 'GET', url: '/donations/123' })

    expect(unknown.statusCode).toBe(404)

    expect(bad.statusCode).toBe(400)
  })

  it('GET /donations lists only donations of the user campaigns, with the donor e-mail', async () => {
    mockGateway()

    await donate()

    const stranger = signIn(app, store, 'Bia')

    const mine = await app.inject({ method: 'GET', url: '/donations', headers: owner.headers })

    const theirs = await app.inject({ method: 'GET', url: '/donations', headers: stranger.headers })

    expect(mine.json().total).toBe(1)

    expect(mine.json().items[0]).toMatchObject({
      donorEmail: 'joao@example.com',
      status: 'pending',
    })

    expect(theirs.json().total).toBe(0)

    const unauthenticated = await app.inject({ method: 'GET', url: '/donations' })

    expect(unauthenticated.statusCode).toBe(401)
  })

  it('GET /donations?campaignId= filters by one of the user campaigns', async () => {
    mockGateway()

    await donate()

    const other = await app.inject({
      method: 'POST',
      url: '/campaigns',
      headers: owner.headers,
      payload: { title: 'Ração do abrigo', description: 'Ração para o mês.', goalCents: 50_000 },
    })

    await donate({ campaignId: other.json().id })

    const list = (id: string) =>
      app.inject({ method: 'GET', url: `/donations?campaignId=${id}`, headers: owner.headers })

    const first = await list(campaignId)

    expect(first.json().total).toBe(1)

    expect(first.json().items[0].campaign.id).toBe(campaignId)

    expect((await list(other.json().id)).json().total).toBe(1)

    expect((await list('nope')).statusCode).toBe(400)
  })

  describe('webhook', () => {
    function send(body: object, signature?: string) {
      const raw = JSON.stringify(body)

      return app.inject({
        method: 'POST',
        url: '/webhooks/juntosefaz',
        headers: {
          'content-type': 'application/json',
          'x-signature': signature ?? signWebhook(raw, WEBHOOK_SECRET),
        },
        payload: raw,
      })
    }

    it('applies a signed status update once', async () => {
      mockGateway()

      await donate()

      const gatewayId = store.donations[0]?.gatewayId as string

      const first = await send({ id: gatewayId, status: 'approved' })

      const repeated = await send({ id: gatewayId, status: 'approved' })

      expect(first.json()).toEqual({ received: true, applied: true })

      expect(repeated.json()).toEqual({ received: true, applied: false })

      expect(store.donations[0]?.status).toBe('approved')
    })

    it('rejects a bad signature without touching the donation', async () => {
      mockGateway()

      await donate()

      const response = await send(
        { id: store.donations[0]?.gatewayId, status: 'approved' },
        'f'.repeat(64),
      )

      expect(response.statusCode).toBe(401)

      expect(store.donations[0]?.status).toBe('pending')
    })

    it('acknowledges events for unknown payments', async () => {
      const response = await send({ id: 'payments_unknown', status: 'approved' })

      expect(response.json()).toEqual({ received: true, applied: false })
    })
  })
})
