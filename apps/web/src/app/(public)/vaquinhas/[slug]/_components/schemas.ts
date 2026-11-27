import { z } from 'zod'

import { parseCurrencyToCents } from '@/lib/format'

export const MIN_DONATION_CENTS = 100

export const MAX_DONATION_CENTS = 5_000_000

export const donationSchema = z.object({
  donorName: z.string().trim().min(2, 'Informe seu nome.').max(80, 'Use no máximo 80 caracteres.'),
  donorEmail: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email('Informe um e-mail válido.').max(100, 'Use no máximo 100 caracteres.')),
  amount: z
    .string()
    .trim()
    .min(1, 'Informe o valor.')
    .transform((value, ctx) => {
      const cents = parseCurrencyToCents(value)

      if (cents === null) {
        ctx.addIssue({ code: 'custom', message: 'Use um valor como 50 ou 25,90.' })

        return z.NEVER
      }

      return cents
    })
    .pipe(
      z
        .number()
        .min(MIN_DONATION_CENTS, 'O valor mínimo é R$ 1,00.')
        .max(MAX_DONATION_CENTS, 'O valor máximo é R$ 50.000,00.'),
    ),
  message: z.string().trim().max(280, 'Use no máximo 280 caracteres.'),
})

export type DonationFormInput = z.input<typeof donationSchema>

export type DonationFormData = z.output<typeof donationSchema>
