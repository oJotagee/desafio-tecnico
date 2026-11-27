import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'

import { createTestApp, signIn } from '../../support/app'
import { type Store, useInMemoryRepositories } from '../../support/memory-repositories'

const campaign = {
  title: 'Cirurgia do Totó',
  description: 'Ajude o Totó a operar a pata depois do acidente.',
  goalCents: 250_000,
}

describe('campaigns routes', () => {
  let store: Store

  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    store = useInMemoryRepositories()

    app = await createTestApp()
  })

  afterEach(async () => {
    await app.close()

    mock.restore()
  })

  async function create(headers: Record<string, string>, payload: object = campaign) {
    return app.inject({ method: 'POST', url: '/campaigns', headers, payload })
  }

  it('POST /campaigns requires a session', async () => {
    const response = await app.inject({ method: 'POST', url: '/campaigns', payload: campaign })

    expect(response.statusCode).toBe(401)
  })

  it('POST /campaigns creates the campaign with a slug from the title', async () => {
    const { user, headers } = signIn(app, store, 'Ana')

    const response = await create(headers)

    expect(response.statusCode).toBe(201)

    expect(response.json()).toMatchObject({
      title: campaign.title,
      goalCents: campaign.goalCents,
      raisedCents: 0,
      ownerName: 'Ana',
      recentDonations: [],
    })

    expect(response.json().slug).toMatch(/^cirurgia-do-toto-[0-9a-f]{6}$/)

    expect(store.campaigns[0]?.ownerId).toBe(user.id)
  })

  it('POST /campaigns rejects a goal below R$ 10,00 and a fractional value', async () => {
    const { headers } = signIn(app, store)

    expect((await create(headers, { ...campaign, goalCents: 999 })).statusCode).toBe(400)

    expect((await create(headers, { ...campaign, goalCents: 1000.5 })).statusCode).toBe(400)
  })

  it('GET /campaigns lists every campaign and /campaigns/mine only the user ones', async () => {
    const ana = signIn(app, store, 'Ana')

    const bia = signIn(app, store, 'Bia')

    await create(ana.headers)

    await create(bia.headers, { ...campaign, title: 'Outra vaquinha' })

    const all = await app.inject({ method: 'GET', url: '/campaigns' })

    const mine = await app.inject({ method: 'GET', url: '/campaigns/mine', headers: bia.headers })

    expect(all.json().total).toBe(2)

    expect(mine.json().items.map((item: { title: string }) => item.title)).toEqual([
      'Outra vaquinha',
    ])
  })

  it('GET /campaigns/:slug returns 404 for an unknown slug', async () => {
    const response = await app.inject({ method: 'GET', url: '/campaigns/nao-existe' })

    expect(response.statusCode).toBe(404)
  })
})
