/** As formas de uma palavra. O japonês só tem `other`. */
export interface PluralForms {
  one?: string
  other: string
}

export interface Format {
  number(value: number): string
  /** O que separa os décimos: vírgula ou ponto. */
  decimalMark: string
  /** A forma certa para a quantidade, sem o número. */
  plural(count: number, forms: PluralForms): string
  /** O número e a forma certa, como `1.234 cards`. */
  count(count: number, forms: PluralForms): string
  /** Um dia como `2026-12-28`. */
  day(day: string): string
  /** Data por extenso e hora, no fuso da máquina. */
  dateTime(date: Date): string
}

export function createFormat(locale: string, dayOptions: Intl.DateTimeFormatOptions): Format {
  const numbers = new Intl.NumberFormat(locale)
  const rules = new Intl.PluralRules(locale)
  // Em UTC, como o texto é lido, para o fuso não mudar o dia.
  const days = new Intl.DateTimeFormat(locale, { ...dayOptions, timeZone: 'UTC' })
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' })

  const plural = (count: number, { one, other }: PluralForms) =>
    // O `Intl` põe o zero do português no singular, mas o app diz "0 cards".
    one !== undefined && count !== 0 && rules.select(count) === 'one' ? one : other

  return {
    number: (value) => numbers.format(value),
    decimalMark: numbers.formatToParts(0.1).find(({ type }) => type === 'decimal')?.value ?? '.',
    plural,
    count: (count, forms) => `${numbers.format(count)} ${plural(count, forms)}`,
    day: (day) => days.format(new Date(`${day}T00:00:00Z`)),
    dateTime: (date) => dates.format(date),
  }
}
