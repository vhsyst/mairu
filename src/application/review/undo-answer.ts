import { formatDateTime } from '../../domain/vaults/date-time'
import { type HistoryProblem, recordEvent, type RecordEventDeps } from '../history/record-event'

export type UndoOutcome = { status: 'undone' } | HistoryProblem

/** Anula uma resposta com um novo registro: a linha dela continua no histórico (RN-49). */
export async function undoAnswer(
  deps: RecordEventDeps & { now: () => Date; newId: () => string },
  input: { answerId: string },
): Promise<UndoOutcome> {
  const now = deps.now()
  const at = formatDateTime(now, -now.getTimezoneOffset())
  const result = await recordEvent(deps, { id: deps.newId(), type: 'undo', target: input.answerId, at })
  return result.status === 'saved' ? { status: 'undone' } : result
}
