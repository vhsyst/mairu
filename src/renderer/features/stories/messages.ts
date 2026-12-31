import type { BlockedByFile, PartHighlights, StoryRefusal, StorySummary } from '../../../shared/ipc'
import { describeBlockedSave } from '../../components/failure-messages'
import type { Texts } from '../../components/language-store'

export function describeSaveFailure(t: Texts, refusal: StoryRefusal): string {
  return refusal.status === 'refused' ? t.stories.refusals[refusal.reason] : describeBlockedSave(t, refusal)
}

export function describeStudyFailure(t: Texts, blocked: BlockedByFile): string {
  return blocked.status === 'problem' ? describeBlockedSave(t, blocked) : t.stories.studyChanged
}

/** O convite do painel para a história recomendada. */
export function describePlace({ stories }: Texts, { status, read, currentPart }: StorySummary): string {
  if (status === 'new') return stories.parts(read.length)
  if (status === 'finished') return stories.rereadInvite
  if (currentPart === null) return stories.allRead
  return stories.stoppedAt(currentPart + 1, read.length)
}

/** O que acontece com os grifos de uma parte excluída (RN-32). Vazio se ela não tem nenhum. */
export function describeLostHighlights({ editor }: Texts, { withNote, withoutNote }: PartHighlights): string {
  const sentences: string[] = []
  if (withNote > 0) sentences.push(editor.lostNotes(withNote))
  if (withoutNote > 0) sentences.push(editor.lostHighlights(withoutNote))
  return sentences.join(' ')
}
