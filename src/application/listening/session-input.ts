import { findSessionFlaw, type ListeningSession, type SessionFlaw } from '../../domain/listening/listening-session'
import { currentStudyDay } from '../review/current-study-day'
import type { ReviewLimits } from '../review/show-review'
import type { SaveOutcomeOf } from '../vaults/outcome'

/** O que o usuário escreveu. Título e link vazios contam como ausentes. */
export interface SessionInput {
  date: string
  title: string
  link: string
  minutes: number
  comprehension: number
  notes: string
}

export type SaveSessionOutcome = SaveOutcomeOf<SessionFlaw | 'marker-in-text'>

export interface CheckSessionDeps {
  reviewLimits: Pick<ReviewLimits, 'dayStart'>
  now: () => Date
}

type CheckedSession =
  | { status: 'valid'; session: Omit<ListeningSession, 'id'> }
  | { status: 'refused'; reason: SessionFlaw }

export function checkSession({ reviewLimits, now }: CheckSessionDeps, input: SessionInput): CheckedSession {
  const { date, minutes, comprehension, notes } = input
  const title = input.title.trim() || null
  const link = input.link.trim() || null
  const session = { date, title, link, minutes, comprehension, notes }
  const reason = findSessionFlaw(session, currentStudyDay(now(), reviewLimits.dayStart))
  return reason === null ? { status: 'valid', session } : { status: 'refused', reason }
}
