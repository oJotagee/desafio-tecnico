import { z } from 'zod'

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Informe um e-mail válido.').max(100, 'Use no máximo 100 caracteres.'))

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Informe a senha.').max(72, 'Use no máximo 72 caracteres.'),
})

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(80, 'Use no máximo 80 caracteres.'),
  email,
  password: z
    .string()
    .min(8, 'A senha precisa de pelo menos 8 caracteres.')
    .max(72, 'Use no máximo 72 caracteres.'),
})

export type LoginData = z.infer<typeof loginSchema>

export type RegisterData = z.infer<typeof registerSchema>
