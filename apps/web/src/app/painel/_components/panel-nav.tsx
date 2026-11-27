'use client'

import { cn } from 'cn'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export const LINKS = [
  { href: '/painel', label: 'Minhas vaquinhas', short: 'Vaquinhas' },
  { href: '/painel/doacoes', label: 'Doações recebidas', short: 'Doações' },
  { href: '/painel/nova', label: 'Nova vaquinha', short: 'Nova' },
] as const

// A página de uma vaquinha fica dentro de "Minhas vaquinhas".
function isActive(pathname: string, href: string) {
  return pathname === href || (href === '/painel' && pathname.startsWith('/painel/vaquinhas/'))
}

export function PanelNav() {
  const pathname = usePathname()

  return (
    <nav
      className="mt-2 mb-8 flex gap-1 overflow-x-auto overflow-y-hidden border-b [scrollbar-width:none]"
      aria-label="Painel"
    >
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={isActive(pathname, link.href) ? 'page' : undefined}
          className={cn(
            '-mb-px flex-1 border-b-2 px-3 py-2 text-center text-sm font-medium whitespace-nowrap transition-colors sm:flex-none',
            isActive(pathname, link.href)
              ? 'border-primary text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          <span className="sm:hidden">{link.short}</span>
          <span className="hidden sm:inline">{link.label}</span>
        </Link>
      ))}
    </nav>
  )
}
