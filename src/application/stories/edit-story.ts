import { releaseAudios, type ReleaseAudioDeps } from '../audio/item-audio'
import type { RenderedPart } from '../notes/list-highlights'
import { relocateHighlights } from '../notes/relocate-highlights'
import type { AudioFilesPort, VaultFilesPort, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { CHANGED_OUTSIDE } from '../vaults/outcome'
import { audiosOf, type SaveStoryOutcome, type StoryInput, writeStory } from './story-content'

/**
 * Os ids da história e das partes não mudam, e por isso o progresso continua valendo. `texts` é o texto
 * renderizado das partes que já tinham id, para reencontrar os grifos (RN-32).
 */
export async function editStory(
  deps: ReleaseAudioDeps & {
    files: Pick<VaultFilesPort, 'save'>
    index: Pick<VaultIndexPort, 'item' | 'notesOf' | 'saveItem'>
    audio: Pick<AudioFilesPort, 'add' | 'discard'>
  },
  input: StoryInput & { id: string; revision: string; texts: readonly RenderedPart[] },
): Promise<SaveStoryOutcome> {
  const story = findItem(deps.index, 'story', input.id)
  if (story?.revision !== input.revision) return CHANGED_OUTSIDE

  // Uma parte sem texto pareceria excluída, e as notas dela sairiam do lugar.
  const rendered = new Set(input.texts.map(({ partId }) => partId))
  const missing = input.parts.find((part) => part.id !== null && !rendered.has(part.id))
  if (missing) throw new Error(`Missing rendered text: ${missing.id}`)

  const result = await writeStory(deps.audio, input, story.value, (content) =>
    deps.files.save(story, { kind: 'story', value: { ...story.value, ...content } }),
  )
  if (result.status !== 'written') return result
  await deps.index.saveItem(result.stored)
  const parts = new Set(input.parts.map((part) => part.id))
  const texts = input.texts.filter(({ partId }) => parts.has(partId))
  await relocateHighlights(deps, { storyPath: story.path, texts })

  const kept = new Set(result.stored.kind === 'story' ? audiosOf(result.stored.value) : [])
  await releaseAudios(deps, audiosOf(story.value).filter((path) => !kept.has(path)))
  return { status: 'saved', id: input.id }
}
