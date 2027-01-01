import { releaseAudios, type ReleaseAudioDeps } from '../audio/item-audio'
import type { RenderedPart } from '../notes/list-highlights'
import { relocateHighlights } from '../notes/relocate-highlights'
import type { AudioFilesPort, VaultFilesPort, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { CHANGED_OUTSIDE } from '../vaults/outcome'
import { audiosOf, type SaveStoryOutcome, type StoryInput, writeStory } from './story-content'
import { hasInvalidTranslation, readSeenTranslation, saveTranslation } from './story-translation'

/**
 * Os ids da história e das partes não mudam, e por isso o progresso continua valendo. `texts` é o texto
 * renderizado das partes que já tinham id, para reencontrar os grifos (RN-32).
 */
export async function editStory(
  deps: ReleaseAudioDeps & {
    files: Pick<VaultFilesPort, 'canStore' | 'create' | 'read' | 'removeTranslation' | 'save'>
    index: Pick<VaultIndexPort, 'item' | 'notesOf' | 'problems' | 'removeItems' | 'saveItem'>
    audio: Pick<AudioFilesPort, 'add' | 'discard'>
    newId: () => string
  },
  input: StoryInput & { id: string; revision: string; translationRevision: string | null; texts: readonly RenderedPart[] },
): Promise<SaveStoryOutcome> {
  const story = findItem(deps.index, 'story', input.id)
  if (story?.revision !== input.revision) return CHANGED_OUTSIDE

  // Uma parte sem texto pareceria excluída, e as notas dela sairiam do lugar.
  const rendered = new Set(input.texts.map(({ partId }) => partId))
  const missing = input.parts.find((part) => part.id !== null && !rendered.has(part.id))
  if (missing) throw new Error(`Missing rendered text: ${missing.id}`)

  // As duas conferências vêm antes, para não gravar só a história.
  if (hasInvalidTranslation(deps.files, input.parts)) return { status: 'refused', reason: 'marker-in-text' }
  const seen = await readSeenTranslation(deps, story.path, input.translationRevision)
  if (seen.status !== 'ready') return seen

  const result = await writeStory(deps.audio, deps.newId, input, story.value, (content) =>
    deps.files.save(story, { kind: 'story', value: { ...story.value, ...content } }),
  )
  if (result.status !== 'written') return result
  await deps.index.saveItem(result.stored)
  const saved = await saveTranslation(deps, { id: input.id, path: story.path }, seen.translation, story.value.parts, result.parts)
  const parts = new Set(input.parts.map((part) => part.id))
  const texts = input.texts.filter(({ partId }) => parts.has(partId))
  await relocateHighlights(deps, { storyPath: story.path, texts })

  const kept = new Set(result.stored.kind === 'story' ? audiosOf(result.stored.value) : [])
  await releaseAudios(deps, audiosOf(story.value).filter((path) => !kept.has(path)))
  return saved ? { status: 'saved', id: input.id } : { status: 'refused', reason: 'translation-not-saved' }
}
