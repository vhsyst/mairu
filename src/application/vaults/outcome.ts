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

/** Um problema na pasta do item, como a de um deck ou de uma história. */
export function findProblemBeside(problems: readonly VaultProblem[], itemPath: string): VaultProblem | undefined {
  const folder = itemPath.slice(0, itemPath.lastIndexOf('/') + 1)
  return problems.find(({ path }) => `${path}/`.startsWith(folder))
}

/** O que um marcador do app no meio do texto do usuário pode causar. */
const MARKER_PROBLEMS: readonly ProblemReason[] = ['ambiguous-text', 'invalid-marker', 'duplicate-id']

export function explainFailure(
  result: Exclude<WriteResult<unknown>, { status: 'saved' }>,
): Blocked | { status: 'refused'; reason: 'marker-in-text' } {
  if (result.status === 'changed-outside') return CHANGED_OUTSIDE
  if (result.status === 'problem') return blockedBy(result.problem)
  if (MARKER_PROBLEMS.includes(result.problem.reason)) return { status: 'refused', reason: 'marker-in-text' }
  throw new Error(`The item cannot be stored: ${result.problem.reason} ${result.problem.detail ?? ''}`)
}
