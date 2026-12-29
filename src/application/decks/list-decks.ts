import type { VaultIndexPort } from '../ports'

export interface DeckSummary {
  id: string
  name: string
  cards: number
  /** Quantas histórias ligadas existem no vault. */
  stories: number
}

/** Todos os decks, em ordem alfabética. */
export function listDecks(index: Pick<VaultIndexPort, 'items' | 'cardCounts'>): DeckSummary[] {
  const counts = index.cardCounts()
  const storyIds = new Set(index.items('story').map(({ value }) => value.id))
  const { compare } = new Intl.Collator('pt-BR', { numeric: true })
  return index
    .items('deck')
    .map(({ path, value }) => ({
      id: value.id,
      name: value.name,
      cards: counts.get(path) ?? 0,
      stories: value.stories.filter((id) => storyIds.has(id)).length,
    }))
    .sort((a, b) => compare(a.name, b.name))
}
