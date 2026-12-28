import type { ProblemReason, VaultProblem, WriteResult } from '../ports'

/** O arquivo impediu a ação. Nada foi gravado. */
export type Blocked =
  /** O item mudou ou sumiu depois que a tela o leu. */
  { status: 'changed-outside' } | { status: 'problem'; path: string; reason: ProblemReason }

/** `Reason` é o que a ação pode recusar no que o usuário escreveu. Nada foi gravado. */
export type SaveOutcomeOf<Reason> = { status: 'saved'; id: string } | { status: 'refused'; reason: Reason } | Blocked
export type DeleteOutcome = { status: 'deleted' } | Blocked

export const CHANGED_OUTSIDE = { status: 'changed-outside' } as const

export function blockedBy({ path, reason }: VaultProblem): Blocked {
  return { status: 'problem', path, reason }
}

export function explainFailure(
  result: Exclude<WriteResult<unknown>, { status: 'saved' }>,
): Blocked | { status: 'refused'; reason: 'marker-in-text' } {
  if (result.status === 'changed-outside') return CHANGED_OUTSIDE
  if (result.status === 'problem') return blockedBy(result.problem)
  if (result.problem.reason === 'ambiguous-text') return { status: 'refused', reason: 'marker-in-text' }
  throw new Error(`The item cannot be stored: ${result.problem.reason} ${result.problem.detail ?? ''}`)
}
