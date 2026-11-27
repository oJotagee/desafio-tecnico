import { headers } from 'next/headers'
import { getToken } from 'next-auth/jwt'

export async function getAccessToken(): Promise<string | null> {
  const requestHeaders = await headers()

  // Em HTTPS o Auth.js grava o cookie como `__Secure-authjs.session-token`;
  // sem isso o getToken procura o nome sem prefixo e não acha a sessão.
  const secureCookie = requestHeaders.get('x-forwarded-proto') === 'https'

  const token = await getToken({
    req: { headers: requestHeaders },
    secret: process.env.AUTH_SECRET,
    secureCookie,
  })

  return token?.accessToken ?? null
}

export async function authHeaders() {
  const accessToken = await getAccessToken()

  if (!accessToken) throw new Error('Usuário não autenticado')

  return { Authorization: `Bearer ${accessToken}` }
}
