import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { releaseAudios, type ReleaseAudioDeps } from '../audio/item-audio'
import { findItem } from '../vaults/find-item'
import { blockedBy, CHANGED_OUTSIDE, type DeleteOutcome } from '../vaults/outcome'

export async function deleteCard(
  deps: ReleaseAudioDeps & {
    files: Pick<VaultFilesPort, 'removeCard'>
    index: Pick<VaultIndexPort, 'item' | 'removeItems'>
  },
  input: { id: string; revision: string },
): Promise<DeleteOutcome> {
  const card = findItem(deps.index, 'card', input.id)
  if (card?.revision !== input.revision) return CHANGED_OUTSIDE
  const result = await deps.files.removeCard(card)
  if (result.status === 'problem') return blockedBy(result.problem)
  if (result.status !== 'removed') return result
  await deps.index.removeItems([card.path])
  await releaseAudios(deps, [card.value.audio])
  return { status: 'deleted' }
}
