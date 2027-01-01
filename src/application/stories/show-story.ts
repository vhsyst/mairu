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

export interface StoryPartDetails extends StoryPart {
  /** `null` se a parte não tem (RN-64). */
  translation: string | null
}

export interface StoryDetails extends StorySummary {
  /** Enviada de volta ao salvar, para não gravar por cima de uma mudança feita por fora. */
  revision: string
  /** Enviada de volta ao salvar ou excluir. `null` se a história não tem o arquivo das traduções. */
  translationRevision: string | null
  /** Enviada de volta ao marcar uma parte ou mudar o estado, para não gravar um evento a mais. */
  progressVersion: string
  audio: string | null
  parts: StoryPartDetails[]
  /** Quantos grifos e post-its ela tem. */
  notes: number
  /** Os grifos de cada parte, na ordem de `parts`. */
  partHighlights: PartHighlights[]
  /** Os decks ligados a ela, em ordem alfabética (RN-11). */
  decks: { id: string; name: string; cards: number }[]
}

/** `null` se a história não existe mais. */
export function showStory(
  index: Pick<VaultIndexPort, 'cardCounts' | 'item' | 'items' | 'notesOf' | 'storyEvents' | 'translationOf'>,
  id: string,
): StoryDetails | null {
  const story = findItem(index, 'story', id)
  if (!story) return null
  const { title, audio, parts } = story.value
  const events = index.storyEvents(id)
  const { status, read, currentPart } = progressOf(parts, events)
  const notes = index.notesOf(story.path)
  const translation = index.translationOf(story.path)
  const translations = new Map(translation?.value.parts.map(({ part, text }) => [part, text]))
  return {
    id,
    revision: story.revision,
    translationRevision: translation?.revision ?? null,
    progressVersion: progressVersionOf(events),
    title,
    audio,
    parts: parts.map((part) => ({ ...part, translation: (part.id !== null && translations.get(part.id)) || null })),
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
