import type { SaveSessionOutcome } from '../../../shared/ipc'
import { describeBlockedSave } from '../../components/failure-messages'
import type { Texts } from '../../components/language-store'

type Refusal = Exclude<SaveSessionOutcome, { status: 'saved' }>

export function describeSaveFailure(t: Texts, refusal: Refusal): string {
  return refusal.status === 'refused' ? t.listening.refusals[refusal.reason] : describeBlockedSave(t, refusal)
}

export type SessionField = 'title' | 'link' | 'minutes' | 'date'

/** Os campos a corrigir. A compreensão não tem borda: o aviso basta. */
export function invalidFields(refusal: Refusal): SessionField[] {
  if (refusal.status !== 'refused') return []
  switch (refusal.reason) {
    case 'empty-session':
      return ['title', 'link']
    case 'invalid-link':
      return ['link']
    case 'invalid-minutes':
      return ['minutes']
    case 'invalid-date':
    case 'future-date':
      return ['date']
    default:
      return []
  }
}
