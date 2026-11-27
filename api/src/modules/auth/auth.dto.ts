import { z } from 'zod'

const email = z.string().trim().toLowerCase().pipe(z.email().max(100))

export const loginBody = z.object({
  email,
  password: z.string().min(1).max(72),
})

export const registerBody = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  password: z.string().min(8).max(72),
})

export const accessTokenResponse = z.object({
  accessToken: z.string(),
})

export type LoginBody = z.infer<typeof loginBody>

export type RegisterBody = z.infer<typeof registerBody>
