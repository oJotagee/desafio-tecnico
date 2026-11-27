'use client'

import { RotateCwIcon, ServerCrashIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'

export default function PublicError({ reset }: { reset: () => void }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ServerCrashIcon />
          </EmptyMedia>
          <EmptyTitle>Não foi possível carregar</EmptyTitle>
          <EmptyDescription>
            O servidor não respondeu. Confira se a API está rodando e tente de novo.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={reset}>
            <RotateCwIcon />
            Tentar de novo
          </Button>
        </EmptyContent>
      </Empty>
    </main>
  )
}
