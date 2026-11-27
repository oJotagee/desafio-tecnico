import { randomUUID } from 'node:crypto'

import { env } from '../../config/env'
import { getUniqueViolation } from '../../shared/db-errors'
import { ConflictError, UnauthorizedError } from '../../shared/errors'
import { hashPassword, verifyPassword } from '../../shared/password'
import { createRefreshToken, parseRefreshToken, secretMatchesHash } from '../../shared/token'
import { usersRepository } from '../users/users.repository'
import type { LoginBody, RegisterBody } from './auth.dto'
import { authRepository } from './auth.repository'

function refreshTokenExpiresAt() {
  return new Date(Date.now() + env.REFRESH_TOKEN_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000)
}

function isSessionActive(session: { revokedAt: Date | null; expiresAt: Date }) {
  return !session.revokedAt && session.expiresAt > new Date()
}

async function startSession(userId: string, userAgent: string | null) {
  const sessionId = randomUUID()

  const { token, secretHash } = createRefreshToken(sessionId)

  const expiresAt = refreshTokenExpiresAt()

  await authRepository.createSession({
    id: sessionId,
    userId,
    refreshTokenHash: secretHash,
    expiresAt,
    userAgent,
  })

  return { userId, sessionId, refreshToken: token, refreshTokenExpiresAt: expiresAt }
}

export const authService = {
  async register({ name, email, password }: RegisterBody, userAgent: string | null = null) {
    try {
      const user = await usersRepository.create({
        name,
        email,
        passwordHash: await hashPassword(password),
      })

      return startSession(user.id, userAgent)
    } catch (error) {
      if (getUniqueViolation(error) === 'users_email_unique') {
        throw new ConflictError('E-mail already registered')
      }

      throw error
    }
  },

  async login({ email, password }: LoginBody, userAgent: string | null = null) {
    const user = await usersRepository.findByEmail(email)

    const isValid = await verifyPassword(password, user?.passwordHash)

    if (!user || !isValid) {
      throw new UnauthorizedError('Invalid email or password')
    }

    return startSession(user.id, userAgent)
  },

  async refresh(refreshToken: string | undefined) {
    const parsed = refreshToken ? parseRefreshToken(refreshToken) : null

    if (!parsed) throw new UnauthorizedError('Invalid refresh token')

    const session = await authRepository.findSessionById(parsed.sessionId)

    if (!session || !isSessionActive(session)) {
      throw new UnauthorizedError('Invalid refresh token')
    }

    if (!secretMatchesHash(parsed.secret, session.refreshTokenHash)) {
      await authRepository.revokeSession(session.id)

      throw new UnauthorizedError('Invalid refresh token')
    }

    const { token, secretHash } = createRefreshToken(session.id)

    const expiresAt = refreshTokenExpiresAt()

    await authRepository.rotateSessionToken(session.id, secretHash, expiresAt)

    return {
      userId: session.userId,
      sessionId: session.id,
      refreshToken: token,
      refreshTokenExpiresAt: expiresAt,
    }
  },

  async logout(refreshToken: string | undefined) {
    const parsed = refreshToken ? parseRefreshToken(refreshToken) : null

    if (!parsed) return

    const session = await authRepository.findSessionById(parsed.sessionId)

    if (session && secretMatchesHash(parsed.secret, session.refreshTokenHash)) {
      await authRepository.revokeSession(session.id)
    }
  },

  async isSessionValid(sessionId: string) {
    const session = await authRepository.findSessionById(sessionId)

    return Boolean(session && isSessionActive(session))
  },
}
