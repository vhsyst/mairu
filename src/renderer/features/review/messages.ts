import type { AnswerOutcome, Rating, UndoOutcome } from '../../../shared/ipc'
import type { Texts } from '../../components/language-store'

export const SKIP = 1

/** RN-16, na ordem das teclas. */
export const RATINGS: readonly Rating[] = [SKIP, 2, 3, 4]

export function describeFailure(
  t: Texts,
  outcome: Exclude<AnswerOutcome | UndoOutcome, { status: 'saved' | 'undone' }>,
): string {
  return outcome.status === 'changed-outside' ? t.review.answerChanged : t.files.saveBlocked(outcome.path)
}
