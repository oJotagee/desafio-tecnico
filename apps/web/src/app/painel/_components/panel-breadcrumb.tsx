'use client'

import { usePathname } from 'next/navigation'

import { PageBreadcrumb } from '@/components/page-breadcrumb'
import { LINKS } from './panel-nav'

export function PanelBreadcrumb() {
  const pathname = usePathname()

  if (pathname.startsWith('/painel/vaquinhas/')) {
    return (
      <PageBreadcrumb
        items={[{ label: 'Painel', href: '/painel' }, { label: 'Detalhes da vaquinha' }]}
      />
    )
  }

  const current = LINKS.find((link) => link.href !== '/painel' && link.href === pathname)

  return (
    <PageBreadcrumb
      items={
        current
          ? [{ label: 'Painel', href: '/painel' }, { label: current.label }]
          : [{ label: 'Painel' }]
      }
    />
  )
}
