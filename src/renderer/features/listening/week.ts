import type { SessionDetails } from '../../../shared/ipc'

export interface DayMinutes {
  /** Como `2026-12-28`. */
  day: string
  minutes: number
}

/** Os sete dias a partir de `start`, com os minutos de MAR de cada um (RN-43). */
export function minutesByDay(start: string, sessions: Pick<SessionDetails, 'date' | 'minutes'>[]): DayMinutes[] {
  const totals = new Map<string, number>()
  for (const { date, minutes } of sessions) totals.set(date, (totals.get(date) ?? 0) + minutes)
  return Array.from({ length: 7 }, (_, index) => {
    // Em UTC, para o horário de verão não repetir nem pular um dia.
    const date = new Date(`${start}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + index)
    const day = date.toISOString().slice(0, 10)
    return { day, minutes: totals.get(day) ?? 0 }
  })
}
