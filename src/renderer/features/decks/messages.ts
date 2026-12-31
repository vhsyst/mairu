import type { DeckRefusal } from '../../../shared/ipc'
import { describeBlockedSave } from '../../components/failure-messages'
import type { Texts } from '../../components/language-store'

export function describeSaveFailure(t: Texts, refusal: DeckRefusal): string {
  return refusal.status === 'refused' ? t.decks.refusals[refusal.reason] : describeBlockedSave(t, refusal)
}
