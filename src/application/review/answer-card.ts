import type { Rating } from '../../domain/history/history-event'
import { formatDateTime } from '../../domain/vaults/date-time'
import { findItem } from '../vaults/find-item'
import type { VaultIndexPort } from '../ports'
import { type HistoryProblem, recordEvent, type RecordEventDeps } from '../history/record-event'

export type AnswerOutcome =
  /** `answerId` serve para desfazer. */
  | { status: 'saved'; answerId: string }
  /** O card saiu do vault ou recebeu outra resposta depois que a tela o mostrou. */
  | { status: 'changed-outside' }
  | HistoryProblem

/** Responde um card (RN-16, RN-23). `lastReviewAt` é o que a tela recebeu com ele. */
export async function answerCard(
  deps: RecordEventDeps & {
    index: Pick<VaultIndexPort, 'item' | 'scheduleOf'>
    now: () => Date
    newId: () => string
  },
  input: { cardId: string; lastReviewAt: string | null; rating: Rating },
): Promise<AnswerOutcome> {
  const { cardId, lastReviewAt, rating } = input
  // Um clique duplo ou um `git pull` não pode contar uma resposta a mais.
  if (!findItem(deps.index, 'card', cardId)) return { status: 'changed-outside' }
  if ((deps.index.scheduleOf(cardId)?.lastReviewAt ?? null) !== lastReviewAt) return { status: 'changed-outside' }

  const now = deps.now()
  const at = formatDateTime(now, -now.getTimezoneOffset())
  const id = deps.newId()
  const result = await recordEvent(deps, { id, type: 'review', card: cardId, rating, at })
  return result.status === 'saved' ? { status: 'saved', answerId: id } : result
}
