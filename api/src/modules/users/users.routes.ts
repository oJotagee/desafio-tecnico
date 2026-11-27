import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'

import { NotFoundError } from '../../shared/errors'
import { userResponse } from './users.dto'
import { usersRepository } from './users.repository'

export const usersRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/me',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Users'],
        summary: 'Get the authenticated user',
        security: [{ bearerAuth: [] }],
        response: { 200: userResponse },
      },
    },
    async (request) => {
      const user = await usersRepository.findById(request.user.sub)

      if (!user) throw new NotFoundError('User not found')

      return user
    },
  )
}
