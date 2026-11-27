import { spyOn } from 'bun:test'
import { randomUUID } from 'node:crypto'

import { buildApp } from '../../../src/app'
import type { Store } from './memory-repositories'

export async function createTestApp() {
  const app = buildApp()

  app.log.level = 'silent'

  await app.ready()

  return app
}

type TestApp = Awaited<ReturnType<typeof createTestApp>>

export function signIn(app: TestApp, store: Store, name = 'Maria') {
  const now = new Date()

  const user = {
    id: randomUUID(),
    name,
    email: `${randomUUID()}@example.com`,
    passwordHash: 'hash',
    createdAt: now,
    updatedAt: now,
  }

  store.users.push(user)

  const session = {
    id: randomUUID(),
    userId: user.id,
    refreshTokenHash: 'hashed-secret',
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    revokedAt: null,
    userAgent: null,
  }

  store.sessions.push(session)

  const token = app.jwt.sign({ sub: user.id, sid: session.id })

  return { user, headers: { authorization: `Bearer ${token}` } }
}

// Fakes the Juntos Se Faz sandbox: answers like the docs and records every call.
export function mockGateway(
  respond: (url: string, init: RequestInit) => { status: number; body: unknown } = (url, init) => {
    const action = url.match(/\/payments\/([^/]+)\/(\w+)$/)

    if (action) {
      const status: Record<string, string> = {
        approve: 'approved',
        decline: 'declined',
        cancel: 'cancelled',
        expire: 'expired',
        refund: 'refunded',
      }

      return { status: 200, body: { id: action[1], status: status[action[2] ?? ''] } }
    }

    const payload = JSON.parse(String(init.body))

    const id = `payments_${randomUUID().replaceAll('-', '').slice(0, 16)}`

    return {
      status: 201,
      body: {
        ...payload,
        id,
        type: 'payments',
        status: 'pending',
        environment: 'staging',
        simulated: true,
        pix_code: `SIMULATED_PIX_NOT_PAYABLE_${id}`,
      },
    }
  },
) {
  const calls: { url: string; init: RequestInit }[] = []

  spyOn(globalThis, 'fetch').mockImplementation((async (input: string | URL, init: RequestInit) => {
    const url = String(input)

    calls.push({ url, init })

    const { status, body } = respond(url, init)

    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    })
  }) as unknown as typeof fetch)

  return calls
}
