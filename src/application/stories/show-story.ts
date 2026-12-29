import { progressOf } from '../../domain/stories/progress'
import type { StoryPart } from '../../domain/stories/story'
import type { VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import type { StorySummary } from './list-stories'

export interface StoryDetails extends StorySummary {
  /** Enviada de volta ao salvar, para não gravar por cima de uma mudança feita por fora. */
  revision: string
  audio: string | null
  parts: StoryPart[]
  /** Quantos grifos e post-its ela tem. */
  notes: number
}

/** `null` se a história não existe mais. */
export function showStory(
  index: Pick<VaultIndexPort, 'item' | 'notesOf' | 'storyEvents'>,
  id: string,
): StoryDetails | null {
  const story = findItem(index, 'story', id)
  if (!story) return null
  const { title, audio, parts } = story.value
  const { status, read, currentPart } = progressOf(parts, index.storyEvents(id))
  const notes = index.notesOf(story.path).length
  return { id, revision: story.revision, title, audio, parts, notes, status, read, currentPart }
}
