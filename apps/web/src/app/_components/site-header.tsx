import { HandHeartIcon, LogOutIcon } from 'lucide-react'
import Link from 'next/link'

import { Button, buttonVariants } from '@/components/ui/button'
import { auth } from '@/lib/auth'
import { logout } from '../_actions/logout'

export async function SiteHeader() {
  const session = await auth()

  return (
    <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <HandHeartIcon className="size-6 text-primary" aria-hidden="true" />
          Vaquinha
        </Link>

        <nav className="flex items-center gap-2">
          {session?.user ? (
            <>
              <Link href="/painel" className={buttonVariants({ variant: 'ghost' })}>
                Painel
              </Link>
              <form action={logout}>
                <Button type="submit" variant="ghost" size="icon" aria-label="Sair">
                  <LogOutIcon />
                </Button>
              </form>
            </>
          ) : (
            <>
              <Link href="/entrar" className={buttonVariants({ variant: 'ghost' })}>
                Entrar
              </Link>
              <Link href="/cadastrar" className={buttonVariants()}>
                Criar vaquinha
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
