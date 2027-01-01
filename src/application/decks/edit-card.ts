import { isBlankCard } from '../../domain/decks/card'
import type { AudioFilesPort, VaultFilesPort, VaultIndexPort } from '../ports'
import { releaseAudios, type ReleaseAudioDeps } from '../audio/item-audio'
import { findItem } from '../vaults/find-item'
import { CHANGED_OUTSIDE, explainFailure } from '../vaults/outcome'
import { type CardAudioChange, prepareCardAudio } from './card-audio'
import type { SaveOutcome } from './outcome'

/** O id não muda, e por isso o histórico de revisão continua valendo (RN-14). */
export async function editCard(
  deps: ReleaseAudioDeps & {
    files: Pick<VaultFilesPort, 'save'>
    index: Pick<VaultIndexPort, 'item' | 'items' | 'saveItem'>
    audio: Pick<AudioFilesPort, 'add' | 'discard'>
  },
  input: { id: string; revision: string; front: string; back: string; audio: CardAudioChange },
): Promise<SaveOutcome> {
  const { front, back } = input
  const card = findItem(deps.index, 'card', input.id)
  if (card?.revision !== input.revision) return CHANGED_OUTSIDE
  const previous = card.value.audio
  const hasAudio = input.audio.type === 'keep' ? previous !== null : input.audio.type !== 'remove'
  if (isBlankCard({ front, hasAudio })) return { status: 'refused', reason: 'empty-card' }

  const audio = await prepareCardAudio(deps, input.audio, card.parentPath, card.value)
  if (audio.status === 'refused') return audio

  let saved = false
  try {
    const value = { ...card.value, front, back, audio: audio.path, clip: audio.clip }
    const result = await deps.files.save(card, { kind: 'card', value })
    if (result.status !== 'saved') return explainFailure(result)
    saved = true
    await deps.index.saveItem(result.stored)
  } finally {
    if (!saved && audio.isNew && audio.path) await deps.audio.discard(audio.path)
  }
  if (previous !== audio.path) await releaseAudios(deps, [previous])
  return { status: 'saved', id: input.id }
}
