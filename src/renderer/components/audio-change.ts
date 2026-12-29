import type { AudioChange, ChosenAudio } from '../../shared/ipc'

/** O áudio escolhido em um formulário, `null` se foi removido, ou `undefined` se nada mudou. */
export type AudioDraft = ChosenAudio | null | undefined

export function audioChangeOf(draft: AudioDraft): AudioChange {
  if (draft === undefined) return { type: 'keep' }
  return draft === null ? { type: 'remove' } : { type: 'replace', chosenId: draft.id }
}

/** O nome do áudio que ficará ao salvar. `current` é o caminho do que já está gravado. */
export function audioNameOf(draft: AudioDraft, current: string | null): string | null {
  if (draft === undefined) return current && audioName(current)
  return draft?.name ?? null
}

/** `audio/climb-5a6b7c8d.mp3` vira `climb-5a6b7c8d.mp3`. */
export function audioName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}
