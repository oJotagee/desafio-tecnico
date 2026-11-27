import { NextResponse } from 'next/server'

import { auth } from './lib/auth'

const GUEST_ONLY = ['/entrar', '/cadastrar']

// Passar por aqui também renova o token e grava o cookie novo no navegador.
export const proxy = auth((request) => {
  const isGuestPage = GUEST_ONLY.includes(request.nextUrl.pathname)

  if (!isGuestPage && !request.auth?.user) {
    return NextResponse.redirect(new URL('/entrar', request.url))
  }

  if (isGuestPage && request.auth?.user) {
    return NextResponse.redirect(new URL('/painel', request.url))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/painel/:path*', '/entrar', '/cadastrar'],
}
