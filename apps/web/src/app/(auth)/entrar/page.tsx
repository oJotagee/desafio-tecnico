import type { Metadata } from 'next'

import { AuthCard } from '../_components/auth-card'
import { AuthForm } from '../_components/auth-form'

export const metadata: Metadata = { title: 'Entrar', robots: { index: false } }

export default function LoginPage() {
  return (
    <AuthCard
      title="Entrar"
      description="Acompanhe suas vaquinhas e as doações recebidas."
      footer={{ text: 'Ainda não tem conta?', link: '/cadastrar', label: 'Criar conta' }}
    >
      <AuthForm mode="login" />
    </AuthCard>
  )
}
