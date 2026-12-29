import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { CHANGED_OUTSIDE, explainFailure } from '../vaults/outcome'
import { linkedStories } from './linked-stories'
import type { SaveOutcome } from './outcome'

export async function editDeck(
  deps: { files: Pick<VaultFilesPort, 'save'>; index: Pick<VaultIndexPort, 'item' | 'saveItem'> },
  input: { id: string; revision: string; name: string; description: string; stories: readonly string[] },
): Promise<SaveOutcome> {
  const name = input.name.trim()
  if (name === '') return { status: 'refused', reason: 'empty-name' }
  const deck = findItem(deps.index, 'deck', input.id)
  if (deck?.revision !== input.revision) return CHANGED_OUTSIDE

  const stories = linkedStories(deps.index, input.stories, deck.value.stories)
  const value = { ...deck.value, name, stories, description: input.description }
  const result = await deps.files.save(deck, { kind: 'deck', value })
  if (result.status !== 'saved') return explainFailure(result)
  await deps.index.saveItem(result.stored)
  return { status: 'saved', id: input.id }
}
