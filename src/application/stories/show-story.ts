import { progressOf } from '../../domain/stories/progress'
import type { StoryPart } from '../../domain/stories/story'
import type { StoredItemOf, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import type { StorySummary } from './list-stories'
import { progressVersionOf } from './story-event'

export interface PartHighlights {
  withNote: number
  withoutNote: number
}

export interface StoryDetails extends StorySummary {
  /** Enviada de volta ao salvar, para não gravar por cima de uma mudança feita por fora. */
  revision: string
  /** Enviada de volta ao marcar uma parte ou mudar o estado, para não gravar um evento a mais. */
  progressVersion: string
  audio: string | null
  parts: StoryPart[]
  /** Quantos grifos e post-its ela tem. */
  notes: number
  /** Os grifos de cada parte, na ordem de `parts`. */
  partHighlights: PartHighlights[]
  /** Os decks ligados a ela, em ordem alfabética (RN-11). */
  decks: { id: string; name: string; cards: number }[]
}

/** `null` se a história não existe mais. */
export function showStory(
  index: Pick<VaultIndexPort, 'cardCounts' | 'item' | 'items' | 'notesOf' | 'storyEvents'>,
  id: string,
): StoryDetails | null {
  const story = findItem(index, 'story', id)
  if (!story) return null
  const { title, audio, parts } = story.value
  const events = index.storyEvents(id)
  const { status, read, currentPart } = progressOf(parts, events)
  const notes = index.notesOf(story.path)
  return {
    id,
    revision: story.revision,
    progressVersion: progressVersionOf(events),
    title,
    audio,
    parts,
    notes: notes.length,
    partHighlights: parts.map((part) => countHighlights(notes, part.id)),
    status,
    read,
    currentPart,
    decks: decksOf(index, id),
  }
}

function countHighlights(notes: readonly StoredItemOf<'note'>[], partId: string | null): PartHighlights {
  const inPart = notes.filter(({ value }) => value.type === 'highlight' && value.part === partId)
  const withNote = inPart.filter(({ value }) => value.text.trim() !== '').length
  return { withNote, withoutNote: inPart.length - withNote }
}

function decksOf(index: Pick<VaultIndexPort, 'cardCounts' | 'items'>, storyId: string): StoryDetails['decks'] {
  const linked = index.items('deck').filter(({ value }) => value.stories.includes(storyId))
  if (linked.length === 0) return []
  const counts = index.cardCounts()
  const { compare } = new Intl.Collator('pt-BR', { numeric: true })
  return linked
    .map(({ path, value: { id, name } }) => ({ id, name, cards: counts.get(path) ?? 0 }))
    .sort((a, b) => compare(a.name, b.name))
}
