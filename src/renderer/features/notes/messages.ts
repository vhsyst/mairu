import type { HighlightDetails, SaveNoteOutcome } from '../../../shared/ipc'
import { describeBlockedSave } from '../../components/failure-messages'
import type { Texts } from '../../components/language-store'

export function describeNoteFailure(t: Texts, outcome: Exclude<SaveNoteOutcome, { status: 'saved' }>): string {
  return outcome.status === 'refused' ? t.notes.refusals[outcome.reason] : describeBlockedSave(t, outcome)
}

/** `position` é a da parte na história, ou -1 se ela não existe mais. */
export function describePlace({ notes }: Texts, { range, note }: HighlightDetails, position: number): string {
  if (!range) return note ? notes.lostWithNote : notes.lost
  return note ? notes.inPartWithNote(position + 1) : notes.inPart(position + 1)
}
