import { z } from 'zod'

import { parseCurrencyToCents } from '@/lib/format'

export const campaignSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Use pelo menos 3 caracteres.')
    .max(120, 'Use no máximo 120 caracteres.'),
  description: z
    .string()
    .trim()
    .min(10, 'Conte um pouco mais (pelo menos 10 caracteres).')
    .max(2000, 'Use no máximo 2000 caracteres.'),
  goal: z
    .string()
    .trim()
    .min(1, 'Informe a meta.')
    .transform((value, ctx) => {
      const cents = parseCurrencyToCents(value)

      if (cents === null) {
        ctx.addIssue({ code: 'custom', message: 'Use um valor como 1500 ou 2.500,00.' })

        return z.NEVER
      }

      return cents
    })
    .pipe(
      z
        .number()
        .min(1_000, 'A meta mínima é R$ 10,00.')
        .max(100_000_000, 'A meta máxima é R$ 1.000.000,00.'),
    ),
})

export type CampaignFormInput = z.input<typeof campaignSchema>

export type CampaignFormData = z.output<typeof campaignSchema>
