import { formatDateTime } from '../../domain/vaults/date-time'
import type { AudioFilesPort, VaultFilesPort, VaultIndexPort } from '../ports'
import { type SaveStoryOutcome, type StoryInput, writeStory } from './story-content'

/** Cria uma história, que não precisa de nenhum deck (RN-01, RN-11). */
export async function createStory(
  deps: {
    files: Pick<VaultFilesPort, 'create'>
    index: Pick<VaultIndexPort, 'saveItem'>
    audio: Pick<AudioFilesPort, 'add' | 'discard'>
    now: () => Date
    newId: () => string
  },
  input: StoryInput,
): Promise<SaveStoryOutcome> {
  const now = deps.now()
  const base = { id: deps.newId(), created: formatDateTime(now, -now.getTimezoneOffset()) }
  const result = await writeStory(deps.audio, input, null, (content) =>
    deps.files.create({ kind: 'story', value: { ...base, ...content } }),
  )
  if (result.status !== 'written') return result
  await deps.index.saveItem(result.stored)
  return { status: 'saved', id: base.id }
}
