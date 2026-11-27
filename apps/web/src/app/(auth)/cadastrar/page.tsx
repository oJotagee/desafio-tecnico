import type { Metadata } from 'next'

import { AuthCard } from '../_components/auth-card'
import { AuthForm } from '../_components/auth-form'

export const metadata: Metadata = { title: 'Criar conta', robots: { index: false } }

export default function RegisterPage() {
  return (
    <AuthCard
      title="Criar conta"
      description="Com a conta você cria vaquinhas e vê o histórico de doações."
      footer={{ text: 'Já tem conta?', link: '/entrar', label: 'Entrar' }}
    >
      <AuthForm mode="register" />
    </AuthCard>
  )
}
