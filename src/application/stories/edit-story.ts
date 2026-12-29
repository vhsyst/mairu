import { releaseAudios, type ReleaseAudioDeps } from '../audio/item-audio'
import type { AudioFilesPort, VaultFilesPort, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { CHANGED_OUTSIDE } from '../vaults/outcome'
import { audiosOf, type SaveStoryOutcome, type StoryInput, writeStory } from './story-content'

/** Os ids da história e das partes não mudam, e por isso o progresso continua valendo. */
export async function editStory(
  deps: ReleaseAudioDeps & {
    files: Pick<VaultFilesPort, 'save'>
    index: Pick<VaultIndexPort, 'item' | 'saveItem'>
    audio: Pick<AudioFilesPort, 'add' | 'discard'>
  },
  input: StoryInput & { id: string; revision: string },
): Promise<SaveStoryOutcome> {
  const story = findItem(deps.index, 'story', input.id)
  if (story?.revision !== input.revision) return CHANGED_OUTSIDE

  const result = await writeStory(deps.audio, input, story.value, (content) =>
    deps.files.save(story, { kind: 'story', value: { ...story.value, ...content } }),
  )
  if (result.status !== 'written') return result
  await deps.index.saveItem(result.stored)

  const kept = new Set(result.stored.kind === 'story' ? audiosOf(result.stored.value) : [])
  await releaseAudios(deps, audiosOf(story.value).filter((path) => !kept.has(path)))
  return { status: 'saved', id: input.id }
}
