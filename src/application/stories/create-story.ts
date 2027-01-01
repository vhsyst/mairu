import { formatDateTime } from '../../domain/vaults/date-time'
import type { AudioFilesPort, VaultFilesPort, VaultIndexPort } from '../ports'
import { type SaveStoryOutcome, type StoryInput, writeStory } from './story-content'
import { hasInvalidTranslation, saveTranslation } from './story-translation'

/** Cria uma história, que não precisa de nenhum deck (RN-01, RN-11). */
export async function createStory(
  deps: {
    files: Pick<VaultFilesPort, 'canStore' | 'create' | 'save' | 'removeTranslation'>
    index: Pick<VaultIndexPort, 'saveItem' | 'removeItems'>
    audio: Pick<AudioFilesPort, 'add' | 'discard'>
    now: () => Date
    newId: () => string
  },
  input: StoryInput,
): Promise<SaveStoryOutcome> {
  if (hasInvalidTranslation(deps.files, input.parts)) return { status: 'refused', reason: 'marker-in-text' }
  const now = deps.now()
  const base = { id: deps.newId(), created: formatDateTime(now, -now.getTimezoneOffset()) }
  const result = await writeStory(deps.audio, deps.newId, input, null, (content) =>
    deps.files.create({ kind: 'story', value: { ...base, ...content } }),
  )
  if (result.status !== 'written') return result
  await deps.index.saveItem(result.stored)
  const saved = await saveTranslation(deps, { ...base, path: result.stored.path }, null, [], result.parts)
  return saved ? { status: 'saved', id: base.id } : { status: 'refused', reason: 'translation-not-saved' }
}
