import type { HistoryEvent } from '../../domain/history/history-event'
import type { HistoryPort, ProblemReason, VaultIndexPort } from '../ports'

/** O histórico desta instalação tem um problema (RN-52, RN-54). Nada foi gravado. */
export interface HistoryProblem {
  status: 'problem'
  path: string
  reason: ProblemReason
}

export interface RecordEventDeps {
  history: Pick<HistoryPort, 'append'>
  index: Pick<VaultIndexPort, 'addEvent'>
}

/** Grava o evento no histórico e só depois no índice (RN-48). */
export async function recordEvent(
  deps: RecordEventDeps,
  event: HistoryEvent,
): Promise<{ status: 'saved' } | HistoryProblem> {
  const result = await deps.history.append(event)
  if (result.status === 'problem') return { status: 'problem', path: result.problem.path, reason: result.problem.reason }
  if (result.status === 'rejected')
    throw new Error(`The event cannot be stored: ${result.problem.reason} ${result.problem.detail ?? ''}`)
  await deps.index.addEvent(result.path, event)
  return { status: 'saved' }
}
