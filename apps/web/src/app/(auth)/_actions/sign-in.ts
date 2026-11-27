'use server'

import { isAxiosError } from 'axios'
import { AuthError, CredentialsSignin } from 'next-auth'

import { api } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/api-error'
import { signIn } from '@/lib/auth'
import { getClientUserAgentHeader } from '@/lib/client-user-agent'
import {
  type LoginData,
  loginSchema,
  type RegisterData,
  registerSchema,
} from '../_components/schemas'

const MESSAGES: Record<string, string> = {
  credentials: 'E-mail ou senha inválidos.',
  too_many_attempts: 'Muitas tentativas. Aguarde um minuto e tente novamente.',
  unavailable: 'Não foi possível entrar agora. Tente novamente em instantes.',
}

type Result = { error?: string }

async function startSession(email: string, password: string): Promise<Result> {
  try {
    await signIn('credentials', { email, password, redirect: false })

    return {}
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      return { error: MESSAGES[error.code] ?? MESSAGES.unavailable }
    }

    if (error instanceof AuthError) return { error: MESSAGES.unavailable }

    throw error
  }
}

export async function login(input: LoginData): Promise<Result> {
  const data = loginSchema.safeParse(input)

  if (!data.success) return { error: 'Confira o e-mail e a senha.' }

  return startSession(data.data.email, data.data.password)
}

export async function register(input: RegisterData): Promise<Result> {
  const data = registerSchema.safeParse(input)

  if (!data.success) return { error: 'Confira os dados informados.' }

  try {
    await api.post('/auth/register', data.data, { headers: await getClientUserAgentHeader() })
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 409) {
      return { error: 'Esse e-mail já tem cadastro. Entre com a sua senha.' }
    }

    return { error: getApiErrorMessage(error, 'Não foi possível criar a conta agora.') }
  }

  return startSession(data.data.email, data.data.password)
}
