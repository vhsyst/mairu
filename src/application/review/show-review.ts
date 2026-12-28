import { buildDailyQueue } from '../../domain/review/daily-queue'
import { studyDayOf } from '../../domain/review/study-day'
import { formatDateTime } from '../../domain/vaults/date-time'
import type { ReviewSettings } from '../../domain/vaults/vault'
import { findItem } from '../decks/find-item'
import type { VaultIndexPort } from '../ports'

/** `today` é o deck do dia, e `again`, o "Rever hoje". */
export type ReviewDeck = 'today' | 'again'

export type ReviewLimits = Pick<ReviewSettings, 'newPerDay' | 'dayStart'>

export interface ReviewCard {
  id: string
  /** Devolvido ao responder, para a resposta valer só para o que a tela mostrou. */
  lastReviewAt: string | null
  front: string
  back: string
  audio: string | null
}

export interface ReviewState {
  /** Quantos cards faltam em cada deck. */
  remaining: Record<ReviewDeck, number>
  /** O próximo card do deck pedido. `null` se ele acabou. */
  card: ReviewCard | null
}

/** O que falta revisar agora e o próximo card de um deck (RF-27, RF-29). */
export function showReview(
  deps: { index: Pick<VaultIndexPort, 'cards' | 'item'>; limits: ReviewLimits; now: () => Date },
  deck: ReviewDeck,
): ReviewState {
  const now = deps.now()
  const { newPerDay, dayStart } = deps.limits
  const today = studyDayOf(formatDateTime(now, -now.getTimezoneOffset()), dayStart)
  const queue = buildDailyQueue(deps.index.cards(), { today, newPerDay })

  const next = deck === 'again' ? queue.reviewAgain[0] : (queue.due[0] ?? queue.new[0])
  const stored = next && findItem(deps.index, 'card', next.id)
  const remaining = { today: queue.due.length + queue.new.length, again: queue.reviewAgain.length }
  if (!next || !stored) return { remaining, card: null }
  const { id, front, back, audio } = stored.value
  return { remaining, card: { id, lastReviewAt: next.schedule?.lastReviewAt ?? null, front, back, audio } }
}
