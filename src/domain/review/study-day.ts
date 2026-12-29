const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

/**
 * Dia de estudo de uma data com fuso, como `2026-12-28` (RN-22). Vale o fuso escrito na própria data, e
 * não o da máquina, para dois computadores calcularem o mesmo dia (RN-50). Dias se comparam como texto.
 */
export function studyDayOf(at: string, dayStart: string): string {
  return toDay(Date.parse(at) + (offsetOf(at) - minutesOf(dayStart)) * MINUTE)
}

export function nextDay(day: string): string {
  return addDays(day, 1)
}

export function addDays(day: string, days: number): string {
  return toDay(Date.parse(day) + days * DAY)
}

/** Instante em que um dia de estudo começa, em um fuso dado em minutos. */
export function startOfStudyDay(day: string, dayStart: string, offsetMinutes: number): Date {
  return new Date(Date.parse(day) + (minutesOf(dayStart) - offsetMinutes) * MINUTE)
}

/** Diferença para o UTC, em minutos, escrita no fim da data: -180 em `-03:00`, 0 em `Z`. */
export function offsetOf(at: string): number {
  const [, sign, time] = /([+-])(\d{2}:\d{2})$/.exec(at) ?? []
  if (time === undefined) return 0
  return sign === '-' ? -minutesOf(time) : minutesOf(time)
}

const toDay = (instant: number) => new Date(instant).toISOString().slice(0, 10)

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
