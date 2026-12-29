import { formatDateTime } from '../../domain/vaults/date-time'
import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { explainFailure } from '../vaults/outcome'
import { linkedStories } from './linked-stories'
import type { SaveOutcome } from './outcome'

export async function createDeck(
  deps: {
    files: Pick<VaultFilesPort, 'create'>
    index: Pick<VaultIndexPort, 'item' | 'saveItem'>
    now: () => Date
    newId: () => string
  },
  input: { name: string; description: string; stories: readonly string[] },
): Promise<SaveOutcome> {
  const name = input.name.trim()
  if (name === '') return { status: 'refused', reason: 'empty-name' }

  const now = deps.now()
  const created = formatDateTime(now, -now.getTimezoneOffset())
  const stories = linkedStories(deps.index, input.stories)
  const deck = { id: deps.newId(), name, stories, created, description: input.description }
  const result = await deps.files.create({ kind: 'deck', value: deck })
  if (result.status !== 'saved') return explainFailure(result)
  await deps.index.saveItem(result.stored)
  return { status: 'saved', id: deck.id }
}
