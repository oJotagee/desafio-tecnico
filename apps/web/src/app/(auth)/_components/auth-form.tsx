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
import { login, register } from '../_actions/sign-in'
import { loginSchema, type RegisterData, registerSchema } from './schemas'

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter()

  const isRegister = mode === 'register'

  const form = useForm<RegisterData>({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema) as never,
    defaultValues: { name: '', email: '', password: '' },
  })

  const { mutate, isPending } = useMutation({
    mutationFn: (data: RegisterData) => (isRegister ? register(data) : login(data)),
    onSuccess: ({ error }) => {
      if (error) {
        toast.error(error)

        return
      }

      router.push('/painel')

      router.refresh()
    },
    onError: () => toast.error('Não foi possível continuar. Tente novamente.'),
  })

  return (
    <form onSubmit={form.handleSubmit((data) => mutate(data))} noValidate>
      <FieldGroup>
        {isRegister && (
          <FormInput
            control={form.control}
            name="name"
            label="Nome"
            inputProps={{ autoComplete: 'name', placeholder: 'Maria Silva' }}
          />
        )}
        <FormInput
          control={form.control}
          name="email"
          label="E-mail"
          inputProps={{ type: 'email', autoComplete: 'email', placeholder: 'voce@email.com' }}
        />
        <FormInput
          control={form.control}
          name="password"
          label="Senha"
          description={isRegister ? 'Pelo menos 8 caracteres.' : undefined}
          inputProps={{
            type: 'password',
            autoComplete: isRegister ? 'new-password' : 'current-password',
            placeholder: '••••••••',
          }}
        />
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending && <LoaderCircleIcon className="animate-spin" />}
          {isRegister ? 'Criar conta' : 'Entrar'}
        </Button>
      </FieldGroup>
    </form>
  )
}
