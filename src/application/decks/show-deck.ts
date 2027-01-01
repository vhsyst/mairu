import type { VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { type CardContent, cardContentOf } from './card-audio'

export interface CardDetails extends CardContent {
  id: string
  /** Enviada de volta ao salvar, para não gravar por cima de uma mudança feita por fora. */
  revision: string
}

export interface DeckDetails {
  id: string
  revision: string
  name: string
  description: string
  /** Os ids como estão no arquivo, também de histórias que não existem. Envie-os de volta ao salvar. */
  storyIds: string[]
  /** As histórias ligadas que existem. */
  stories: { id: string; title: string }[]
  cards: CardDetails[]
}

/** O deck com todos os seus cards, do criado primeiro ao último (RF-25). `null` se ele não existe mais. */
export function showDeck(index: Pick<VaultIndexPort, 'item' | 'cardsOf'>, id: string): DeckDetails | null {
  const deck = findItem(index, 'deck', id)
  if (!deck) return null
  const cards = index
    .cardsOf(deck.path)
    .sort((a, b) => Date.parse(a.value.created) - Date.parse(b.value.created))
    .map(({ revision, value }) => ({ id: value.id, revision, ...cardContentOf(value) }))
  const { name, description, stories: storyIds } = deck.value
  const stories = storyIds.flatMap((storyId) => {
    const story = findItem(index, 'story', storyId)
    return story ? [{ id: storyId, title: story.value.title }] : []
  })
  return { id, revision: deck.revision, name, description, storyIds, stories, cards }
}
