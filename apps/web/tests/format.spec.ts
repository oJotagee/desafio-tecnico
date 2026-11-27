import { describe, expect, it } from 'bun:test'

import { formatCurrency, parseCurrencyToCents, progress } from '../src/lib/format'

describe('parseCurrencyToCents', () => {
  it.each([
    ['50', 5000],
    ['50,5', 5050],
    ['25,90', 2590],
    ['50.5', 5050],
    ['R$ 1.234,56', 123456],
    ['2.500', 250000],
    ['1500', 150000],
  ])('%s -> %d', (text, cents) => {
    expect(parseCurrencyToCents(text)).toBe(cents)
  })

  it.each(['', 'abc', '1,234,5', '10,999', '-5'])('rejects %p', (text) => {
    expect(parseCurrencyToCents(text)).toBeNull()
  })
})

it('formats cents as BRL and caps progress at 100%', () => {
  expect(formatCurrency(123456).replace(/\s/g, ' ')).toBe('R$ 1.234,56')

  expect(progress(15000, 10000)).toBe(100)

  expect(progress(2500, 10000)).toBe(25)
})
