'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { LoaderCircleIcon, QrCodeIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { FormInput } from '@/components/form-input'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { createDonation } from '../../../_actions/donations'
import { type DonationFormData, type DonationFormInput, donationSchema } from './schemas'

const QUICK_AMOUNTS = ['20', '50', '100']

export function DonationForm({ campaignId }: { campaignId: string }) {
  const router = useRouter()

  const form = useForm<DonationFormInput, unknown, DonationFormData>({
    resolver: zodResolver(donationSchema),
    defaultValues: { donorName: '', donorEmail: '', amount: '', message: '' },
  })

  const { mutate, isPending } = useMutation({
    mutationFn: () => createDonation(campaignId, form.getValues()),
    onSuccess: (result) => {
      if (result.error !== undefined) {
        toast.error(result.error)

        return
      }

      router.push(`/doacoes/${result.data.id}`)
    },
    onError: () => toast.error('Não foi possível iniciar a doação. Tente novamente.'),
  })

  return (
    <form onSubmit={form.handleSubmit(() => mutate())} noValidate>
      <FieldGroup>
        <div className="flex gap-2">
          {QUICK_AMOUNTS.map((amount) => (
            <Button
              key={amount}
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => form.setValue('amount', amount, { shouldValidate: true })}
            >
              R$ {amount}
            </Button>
          ))}
        </div>
        <FormInput
          control={form.control}
          name="amount"
          label="Valor (R$)"
          inputProps={{ inputMode: 'decimal', placeholder: '50,00' }}
        />
        <FormInput
          control={form.control}
          name="donorName"
          label="Seu nome"
          inputProps={{ autoComplete: 'name', placeholder: 'Como vai aparecer na vaquinha' }}
        />
        <FormInput
          control={form.control}
          name="donorEmail"
          label="E-mail"
          description="Só quem criou a vaquinha vê o seu e-mail."
          inputProps={{ type: 'email', autoComplete: 'email', placeholder: 'voce@email.com' }}
        />
        <FormInput
          control={form.control}
          name="message"
          label="Mensagem (opcional)"
          multiline
          inputProps={{ placeholder: 'Deixe um recado de apoio' }}
        />
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? <LoaderCircleIcon className="animate-spin" /> : <QrCodeIcon />}
          {isPending ? 'Gerando PIX...' : 'Doar com PIX'}
        </Button>
      </FieldGroup>
    </form>
  )
}
