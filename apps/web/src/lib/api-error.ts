import { isAxiosError } from 'axios'

const MESSAGE_BY_STATUS: Record<number, string> = {
  400: 'Confira os dados informados e tente novamente.',
  401: 'Sua sessão expirou. Entre novamente para continuar.',
  404: 'Não encontramos o que você procurava.',
  429: 'Muitas tentativas em pouco tempo. Aguarde um instante e tente novamente.',
  502: 'O gateway de pagamento respondeu de forma inesperada. Tente novamente.',
  503: 'O gateway de pagamento está indisponível no momento. Tente novamente em instantes.',
}

const NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'

// A API responde em inglês; o usuário vê a mensagem em português pelo status.
export function getApiErrorMessage(
  error: unknown,
  fallback: string,
  overrides: Record<number, string> = {},
): string {
  if (!isAxiosError(error)) return fallback

  if (!error.response) return NETWORK_ERROR_MESSAGE

  const { status } = error.response

  return overrides[status] ?? MESSAGE_BY_STATUS[status] ?? fallback
}
