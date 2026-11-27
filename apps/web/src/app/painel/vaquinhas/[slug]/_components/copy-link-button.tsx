'use client'

import { LinkIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'

export function CopyLinkButton({ slug }: { slug: string }) {
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/vaquinhas/${slug}`)

      toast.success('Link copiado. Agora é só compartilhar.')
    } catch {
      toast.error('Não foi possível copiar o link.')
    }
  }

  return (
    <Button variant="outline" onClick={copyLink} className="flex-1 sm:flex-none">
      <LinkIcon />
      Copiar link
    </Button>
  )
}
