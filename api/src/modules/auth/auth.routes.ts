import type { FastifyReply, FastifyRequest } from 'fastify'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'

import { env } from '../../config/env'
import { authRateLimit } from '../../plugins/security'
import { accessTokenResponse, loginBody, registerBody } from './auth.dto'
import { authService } from './auth.service'

const REFRESH_COOKIE = 'refreshToken'

const refreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/auth',
} as const

function readUserAgent(request: FastifyRequest) {
  const value = request.headers['x-client-user-agent']

  return typeof value === 'string' ? value.slice(0, 255) : null
}

function setRefreshCookie(reply: FastifyReply, token: string, expires: Date) {
  reply.setCookie(REFRESH_COOKIE, token, { ...refreshCookieOptions, expires })
}

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  function issue(
    reply: FastifyReply,
    session: {
      userId: string
      sessionId: string
      refreshToken: string
      refreshTokenExpiresAt: Date
    },
  ) {
    setRefreshCookie(reply, session.refreshToken, session.refreshTokenExpiresAt)

    return { accessToken: app.jwt.sign({ sub: session.userId, sid: session.sessionId }) }
  }

  app.post(
    '/register',
    {
      config: { rateLimit: authRateLimit.register },
      schema: {
        tags: ['Auth'],
        summary: 'Create an account and start a session',
        description:
          'Returns the access token and sets the refresh token in an httpOnly cookie. 409 when the e-mail is taken.',
        body: registerBody,
        response: { 201: accessTokenResponse },
      },
    },
    async (request, reply) => {
      const session = await authService.register(request.body, readUserAgent(request))

      return reply.status(201).send(issue(reply, session))
    },
  )

  app.post(
    '/login',
    {
      config: { rateLimit: authRateLimit.login },
      schema: {
        tags: ['Auth'],
        summary: 'Authenticate with email and password',
        description:
          'Returns the access token and sets the refresh token in an httpOnly cookie. The web sends the browser user agent in x-client-user-agent.',
        body: loginBody,
        response: { 200: accessTokenResponse },
      },
    },
    async (request, reply) => {
      const session = await authService.login(request.body, readUserAgent(request))

      return issue(reply, session)
    },
  )

  app.post(
    '/refresh',
    {
      config: { rateLimit: authRateLimit.refresh },
      schema: {
        tags: ['Auth'],
        summary: 'Get a new access token',
        description: 'Uses the refresh token cookie. The cookie is rotated on every call.',
        response: { 200: accessTokenResponse },
      },
    },
    async (request, reply) => {
      try {
        const session = await authService.refresh(request.cookies[REFRESH_COOKIE])

        return issue(reply, session)
      } catch (error) {
        reply.clearCookie(REFRESH_COOKIE, refreshCookieOptions)

        throw error
      }
    },
  )

  app.post(
    '/logout',
    {
      schema: {
        tags: ['Auth'],
        summary: 'End the current session',
        description: 'Revokes the session from the refresh token cookie and clears it.',
        response: { 204: z.null() },
      },
    },
    async (request, reply) => {
      await authService.logout(request.cookies[REFRESH_COOKIE])

      reply.clearCookie(REFRESH_COOKIE, refreshCookieOptions)

      return reply.status(204).send(null)
    },
  )
}
