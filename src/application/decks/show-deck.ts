import type { VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'

export interface CardDetails {
  id: string
  /** Enviada de volta ao salvar, para não gravar por cima de uma mudança feita por fora. */
  revision: string
  front: string
  back: string
  audio: string | null
}

export interface DeckDetails {
  id: string
  revision: string
  name: string
  description: string
  cards: CardDetails[]
}

/** O deck com todos os seus cards, do criado primeiro ao último (RF-25). `null` se ele não existe mais. */
export function showDeck(index: Pick<VaultIndexPort, 'item' | 'cardsOf'>, id: string): DeckDetails | null {
  const deck = findItem(index, 'deck', id)
  if (!deck) return null
  const cards = index
    .cardsOf(deck.path)
    .sort((a, b) => Date.parse(a.value.created) - Date.parse(b.value.created))
    .map(({ revision, value: { id, front, back, audio } }) => ({ id, revision, front, back, audio }))
  const { name, description } = deck.value
  return { id, revision: deck.revision, name, description, cards }
}
