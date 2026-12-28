import type { ProblemReason, VaultProblem, WriteResult } from '../ports'

/** Por que uma ação em um deck ou card não foi feita. Nada foi gravado. */
export type Refusal =
  | {
      status: 'refused'
      reason: 'empty-name' | 'empty-card' | 'marker-in-text' | 'audio-missing' | 'audio-unsupported'
    }
  /** O item mudou ou sumiu depois que a tela o leu. */
  | { status: 'changed-outside' }
  | { status: 'problem'; path: string; reason: ProblemReason }

export type SaveOutcome = { status: 'saved'; id: string } | Refusal
export type DeleteOutcome = { status: 'deleted' } | Refusal

export const CHANGED_OUTSIDE = { status: 'changed-outside' } as const

export function blockedBy({ path, reason }: VaultProblem): Refusal {
  return { status: 'problem', path, reason }
}

export function explainFailure(result: Exclude<WriteResult<unknown>, { status: 'saved' }>): Refusal {
  if (result.status === 'changed-outside') return CHANGED_OUTSIDE
  if (result.status === 'problem') return blockedBy(result.problem)
  if (result.problem.reason === 'ambiguous-text') return { status: 'refused', reason: 'marker-in-text' }
  throw new Error(`The item cannot be stored: ${result.problem.reason} ${result.problem.detail ?? ''}`)
}
