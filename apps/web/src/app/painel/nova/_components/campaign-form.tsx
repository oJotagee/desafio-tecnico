'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { LoaderCircleIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { FormInput } from '@/components/form-input'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { createCampaign } from '../_actions/create-campaign'
import { type CampaignFormData, type CampaignFormInput, campaignSchema } from './schemas'

export function CampaignForm() {
  const router = useRouter()

  const form = useForm<CampaignFormInput, unknown, CampaignFormData>({
    resolver: zodResolver(campaignSchema),
    defaultValues: { title: '', description: '', goal: '' },
  })

  const { mutate, isPending } = useMutation({
    mutationFn: () => createCampaign(form.getValues()),
    onSuccess: (result) => {
      if (result.error !== undefined) {
        toast.error(result.error)

        return
      }

      toast.success('Vaquinha criada! Compartilhe o link.')

      router.push(`/vaquinhas/${result.data.slug}`)
    },
    onError: () => toast.error('Não foi possível criar a vaquinha. Tente novamente.'),
  })

  return (
    <form onSubmit={form.handleSubmit(() => mutate())} noValidate>
      <FieldGroup>
        <FormInput
          control={form.control}
          name="title"
          label="Título"
          inputProps={{ placeholder: 'Cirurgia do Totó' }}
        />
        <FormInput
          control={form.control}
          name="goal"
          label="Meta (R$)"
          inputProps={{ inputMode: 'decimal', placeholder: '2.500,00' }}
        />
        <FormInput
          control={form.control}
          name="description"
          label="História"
          description="Explique para que é o dinheiro e como ele vai ajudar."
          multiline
        />
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending && <LoaderCircleIcon className="animate-spin" />}
          Criar vaquinha
        </Button>
      </FieldGroup>
    </form>
  )
}
