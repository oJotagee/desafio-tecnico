import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth'
import { PanelBreadcrumb } from './_components/panel-breadcrumb'
import { PanelNav } from './_components/panel-nav'

export const metadata: Metadata = { title: 'Painel', robots: { index: false } }

export default async function PanelLayout({ children }: LayoutProps<'/painel'>) {
  const session = await auth()

  if (!session?.user) redirect('/entrar')

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">
      <PanelBreadcrumb />
      <p className="mt-4 text-sm text-muted-foreground">Olá, {session.user.name}</p>
      <PanelNav />
      {children}
    </main>
  )
}
