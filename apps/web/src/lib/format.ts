const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

const dateTime = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
})

export function formatCurrency(cents: number) {
  return brl.format(cents / 100)
}

export function formatDateTime(iso: string) {
  return dateTime.format(new Date(iso))
}

// "1.234,56", "R$ 50" ou "50.5" viram centavos; null quando não é um valor.
export function parseCurrencyToCents(text: string): number | null {
  const clean = text.replace(/[R$\s]/g, '')

  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+([.,]\d{1,2})?$/.test(clean)) return null

  const normalized = clean.includes(',')
    ? clean.replaceAll('.', '').replace(',', '.')
    : /\.\d{3}$/.test(clean)
      ? clean.replaceAll('.', '')
      : clean

  return Math.round(Number(normalized) * 100)
}

export function progress(raisedCents: number, goalCents: number) {
  return Math.min(100, Math.round((raisedCents / goalCents) * 100))
}
