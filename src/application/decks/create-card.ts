import { isBlankCard } from '../../domain/decks/card'
import { formatDateTime } from '../../domain/vaults/date-time'
import type { AudioFilesPort, VaultFilesPort, VaultIndexPort } from '../ports'
import { prepareAudio } from '../audio/item-audio'
import { findItem } from '../vaults/find-item'
import { CHANGED_OUTSIDE, explainFailure } from '../vaults/outcome'
import type { SaveOutcome } from './outcome'

/** Cria um card em um deck (RN-10). `audioSource` é o arquivo a copiar, se houver (RN-34, RN-35). */
export async function createCard(
  deps: {
    files: Pick<VaultFilesPort, 'create'>
    index: Pick<VaultIndexPort, 'item' | 'saveItem'>
    audio: Pick<AudioFilesPort, 'add' | 'discard'>
    now: () => Date
    newId: () => string
  },
  input: { deckId: string; front: string; back: string; audioSource: string | null },
): Promise<SaveOutcome> {
  const { front, back, audioSource } = input
  if (isBlankCard({ front, audio: audioSource })) return { status: 'refused', reason: 'empty-card' }
  const deck = findItem(deps.index, 'deck', input.deckId)
  if (!deck) return CHANGED_OUTSIDE

  const audio = await prepareAudio(
    deps.audio,
    audioSource === null ? { type: 'keep' } : { type: 'replace', source: audioSource },
    null,
  )
  if (audio.status === 'refused') return audio

  let saved = false
  try {
    const now = deps.now()
    const created = formatDateTime(now, -now.getTimezoneOffset())
    const card = { id: deps.newId(), audio: audio.path, created, front, back }
    const result = await deps.files.create({ kind: 'card', value: card, parentPath: deck.path })
    if (result.status !== 'saved') return explainFailure(result)
    saved = true
    await deps.index.saveItem(result.stored)
    return { status: 'saved', id: card.id }
  } finally {
    if (!saved && audio.isNew && audio.path) await deps.audio.discard(audio.path)
  }
}
