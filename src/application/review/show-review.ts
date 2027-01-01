import { buildDailyQueue } from '../../domain/review/daily-queue'
import type { ReviewSettings } from '../../domain/vaults/vault'
import { type CardContent, cardContentOf } from '../decks/card-audio'
import { findItem } from '../vaults/find-item'
import type { VaultIndexPort } from '../ports'
import { currentStudyDay } from './current-study-day'

/** `today` é o deck do dia, e `again`, o "Rever hoje". */
export type ReviewDeck = 'today' | 'again'

export type ReviewLimits = Pick<ReviewSettings, 'newPerDay' | 'dayStart'>

export interface ReviewCard extends CardContent {
  id: string
  /** Devolvido ao editar, para não gravar por cima de uma mudança feita por fora. */
  revision: string
  /** Devolvido ao responder, para a resposta valer só para o que a tela mostrou. */
  lastReviewAt: string | null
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
  const { newPerDay, dayStart } = deps.limits
  const today = currentStudyDay(deps.now(), dayStart)
  const queue = buildDailyQueue(deps.index.cards(), { today, newPerDay })

  const next = deck === 'again' ? queue.reviewAgain[0] : (queue.due[0] ?? queue.new[0])
  const stored = next && findItem(deps.index, 'card', next.id)
  const remaining = { today: queue.due.length + queue.new.length, again: queue.reviewAgain.length }
  if (!next || !stored) return { remaining, card: null }
  const lastReviewAt = next.schedule?.lastReviewAt ?? null
  return { remaining, card: { id: next.id, revision: stored.revision, lastReviewAt, ...cardContentOf(stored.value) } }
}
