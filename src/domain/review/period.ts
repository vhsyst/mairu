const DAY = 24 * 60 * 60_000

/** Dias de estudo, como `2026-12-28`. Os dois extremos entram. */
export interface Period {
  start: string
  end: string
}

/** A semana de um dia, de segunda a domingo (RN-43). */
export function weekOf(day: string): Period {
  const instant = Date.parse(day)
  const daysSinceMonday = (new Date(instant).getUTCDay() + 6) % 7
  const monday = instant - daysSinceMonday * DAY
  return { start: toDay(monday), end: toDay(monday + 6 * DAY) }
}

/** O mês do calendário de um dia (RN-43). */
export function monthOf(day: string): Period {
  const date = new Date(day)
  const lastDay = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)
  return { start: `${day.slice(0, 7)}-01`, end: toDay(lastDay) }
}

export function isWithin(day: string, { start, end }: Period): boolean {
  return start <= day && day <= end
}

const toDay = (instant: number) => new Date(instant).toISOString().slice(0, 10)
