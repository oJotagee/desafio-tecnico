import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'

import { buildApp } from '../../../../src/app'
import { type Store, useInMemoryRepositories } from '../../support/memory-repositories'

const account = { name: 'Maria Silva', email: 'maria@example.com', password: 'senha-forte-123' }

const credentials = { email: account.email, password: account.password }

describe('auth routes', () => {
  let store: Store

  let app: ReturnType<typeof buildApp>

  beforeEach(async () => {
    store = useInMemoryRepositories()

    app = buildApp()

    app.log.level = 'silent'

    app.register(async (instance) => {
      instance.get('/protected', { onRequest: [instance.authenticate] }, async (request) => ({
        sub: request.user.sub,
      }))
    })

    await app.ready()
  })

  afterEach(async () => {
    await app.close()

    mock.restore()
  })

  function register(payload: Record<string, unknown> = account) {
    return app.inject({ method: 'POST', url: '/auth/register', payload })
  }

  function login(payload: Record<string, unknown> = credentials) {
    return app.inject({ method: 'POST', url: '/auth/login', payload })
  }

  function refreshCookie(response: { cookies: { name: string; value: string }[] }) {
    return response.cookies.find((cookie) => cookie.name === 'refreshToken')
  }

  it('POST /auth/register creates the user with a hashed password and starts a session', async () => {
    const response = await register()

    expect(response.statusCode).toBe(201)

    expect(response.json().accessToken).toBeString()

    expect(refreshCookie(response)).toMatchObject({ httpOnly: true, sameSite: 'Strict' })

    expect(store.users).toHaveLength(1)

    expect(store.users[0]?.passwordHash).not.toBe(account.password)

    expect(store.sessions[0]?.userId).toBe(store.users[0]?.id as string)
  })

  it('POST /auth/register returns 409 for a taken e-mail', async () => {
    await register()

    const response = await register({ ...account, email: ' MARIA@example.com ' })

    expect(response.statusCode).toBe(409)
  })

  it('POST /auth/register validates the body', async () => {
    const response = await register({ name: 'M', email: 'nope', password: '123' })

    expect(response.statusCode).toBe(400)

    expect(response.json().issues.map((issue: { field: string }) => issue.field)).toEqual([
      'name',
      'email',
      'password',
    ])
  })

  it('POST /auth/login returns a token whose subject is the user', async () => {
    await register()

    const { accessToken } = (await login()).json()

    const response = await app.inject({
      method: 'GET',
      url: '/protected',
      headers: { authorization: `Bearer ${accessToken}` },
    })

    expect(response.json().sub).toBe(store.users[0]?.id as string)
  })

  it('POST /auth/login rejects a wrong password and an unknown e-mail with the same message', async () => {
    await register()

    const wrongPassword = await login({ ...credentials, password: 'nope' })

    const wrongEmail = await login({ ...credentials, email: 'other@example.com' })

    expect(wrongPassword.statusCode).toBe(401)

    expect(wrongEmail.statusCode).toBe(401)

    expect(wrongPassword.json()).toEqual(wrongEmail.json())
  })

  it('POST /auth/login is rate limited to 5 attempts per minute', async () => {
    const statuses: number[] = []

    for (let attempt = 0; attempt < 6; attempt++) {
      statuses.push((await login({ ...credentials, password: 'nope' })).statusCode)
    }

    expect(statuses).toEqual([401, 401, 401, 401, 401, 429])
  })

  it('POST /auth/refresh rotates the refresh token and the old one stops working', async () => {
    const first = refreshCookie(await register())

    const refreshed = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      cookies: { refreshToken: first?.value ?? '' },
    })

    expect(refreshed.statusCode).toBe(200)

    expect(refreshCookie(refreshed)?.value).not.toBe(first?.value)

    const reused = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      cookies: { refreshToken: first?.value ?? '' },
    })

    expect(reused.statusCode).toBe(401)

    expect(store.sessions[0]?.revokedAt).not.toBeNull()
  })

  it('POST /auth/logout revokes the session and the access token stops working', async () => {
    const registered = await register()

    const { accessToken } = registered.json()

    const logout = await app.inject({
      method: 'POST',
      url: '/auth/logout',
      cookies: { refreshToken: refreshCookie(registered)?.value ?? '' },
    })

    expect(logout.statusCode).toBe(204)

    const response = await app.inject({
      method: 'GET',
      url: '/protected',
      headers: { authorization: `Bearer ${accessToken}` },
    })

    expect(response.statusCode).toBe(401)
  })

  it('GET /users/me returns the user without the password hash', async () => {
    const { accessToken } = (await register()).json()

    const response = await app.inject({
      method: 'GET',
      url: '/users/me',
      headers: { authorization: `Bearer ${accessToken}` },
    })

    expect(response.statusCode).toBe(200)

    expect(response.json()).toMatchObject({ name: account.name, email: account.email })

    expect(response.json().passwordHash).toBeUndefined()
  })
})
