'use client'

import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { useState } from 'react'
import { type Control, Controller, type FieldPath, type FieldValues } from 'react-hook-form'

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Textarea } from '@/components/ui/textarea'

interface FormInputProps<T extends FieldValues> {
  // biome-ignore lint/suspicious/noExplicitAny: forms with a zod transform have a different output type
  control: Control<T, any, any>
  name: FieldPath<T>
  label: string
  description?: string
  multiline?: boolean
  inputProps?: React.ComponentProps<'input'>
}

// Campo do react-hook-form com label, descrição e erro do zod, no padrão do shadcn Field.
export function FormInput<T extends FieldValues>({
  control,
  name,
  label,
  description,
  multiline,
  inputProps,
}: FormInputProps<T>) {
  const [visible, setVisible] = useState(false)

  const isPassword = inputProps?.type === 'password'

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
          {multiline ? (
            <Textarea
              {...field}
              id={field.name}
              rows={5}
              placeholder={inputProps?.placeholder}
              aria-invalid={fieldState.invalid}
            />
          ) : isPassword ? (
            <InputGroup>
              <InputGroupInput
                {...inputProps}
                {...field}
                id={field.name}
                type={visible ? 'text' : 'password'}
                aria-invalid={fieldState.invalid}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={visible}
                  onClick={() => setVisible((value) => !value)}
                >
                  {visible ? <EyeOffIcon /> : <EyeIcon />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          ) : (
            <Input {...inputProps} {...field} id={field.name} aria-invalid={fieldState.invalid} />
          )}
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  )
}
