const MINUTE = 60_000

/**
 * Data no formato do vault, como `2026-12-28T10:33:05.123-03:00`. `offsetMinutes` é a diferença para o
 * UTC, positiva a leste: -180 em Brasília. É o oposto do sinal de `Date.getTimezoneOffset()`.
 */
export function formatDateTime(date: Date, offsetMinutes: number): string {
  const local = new Date(date.getTime() + offsetMinutes * MINUTE).toISOString().slice(0, -1)
  const distance = Math.abs(offsetMinutes)
  const twoDigits = (value: number) => String(value).padStart(2, '0')
  const sign = offsetMinutes < 0 ? '-' : '+'
  return `${local}${sign}${twoDigits(Math.floor(distance / 60))}:${twoDigits(distance % 60)}`
}
