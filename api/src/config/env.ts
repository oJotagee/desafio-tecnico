import { z } from 'zod'

const blankAsUnset = (value: unknown) => (value === '' ? undefined : value)

const optionalText = (min: number) => z.preprocess(blankAsUnset, z.string().min(min).optional())

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8080),
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_IN_DAYS: z.coerce.number().int().positive().default(30),
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:3000')
    .transform((value) => value.split(',').map((origin) => origin.trim()))
    .pipe(z.array(z.url())),
  JUNTOSEFAZ_API_URL: z
    .url({ protocol: /^https?$/ })
    .default('https://www.juntosefaz.com.br/gateway/api/v1')
    .transform((value) => value.replace(/\/+$/, '')),
  JUNTOSEFAZ_TOKEN: optionalText(1),
  JUNTOSEFAZ_WEBHOOK_SECRET: optionalText(32),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment variables:')
  console.error(z.prettifyError(parsed.error))

  process.exit(1)
}

export const env = parsed.data
