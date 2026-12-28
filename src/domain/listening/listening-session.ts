import { isWebLink } from '../links/web-link'
import { isWithin, type Period } from '../review/period'

/** Sessão de MAR. Tem título, link ou os dois (RN-37). */
export interface ListeningSession {
  id: string
  /** Data local, como `2026-12-28`. */
  date: string
  title: string | null
  link: string | null
  minutes: number
  /** De 1 a 5. */
  comprehension: number
  /** O que ficou na cabeça. */
  notes: string
}

export type SessionFlaw =
  | 'empty-session'
  | 'invalid-link'
  | 'invalid-minutes'
  | 'invalid-comprehension'
  | 'invalid-date'
  | 'future-date'

/** O que impede de gravar a sessão, ou `null`. `today` é o dia de estudo atual. */
export function findSessionFlaw(session: Omit<ListeningSession, 'id'>, today: string): SessionFlaw | null {
  const { title, link, minutes, comprehension, date } = session
  // RN-37
  if (title === null && link === null) return 'empty-session'
  if (link !== null && !isWebLink(link)) return 'invalid-link'
  if (!isDay(date)) return 'invalid-date'
  if (date > today) return 'future-date'
  if (!Number.isSafeInteger(minutes) || minutes < 1) return 'invalid-minutes'
  if (!Number.isInteger(comprehension) || comprehension < 1 || comprehension > 5) return 'invalid-comprehension'
  return null
}

/** Só as sessões registradas contam (RN-41), e cada repetição soma (RN-40). */
export function sumMinutes(sessions: readonly ListeningSession[], period: Period): number {
  return sessions.filter(({ date }) => isWithin(date, period)).reduce((total, { minutes }) => total + minutes, 0)
}

function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  // 30 de fevereiro pode virar 2 de março.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}
