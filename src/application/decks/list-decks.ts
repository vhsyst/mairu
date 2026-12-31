import type { VaultIndexPort } from '../ports'

export interface DeckSummary {
  id: string
  name: string
  cards: number
  /** As histórias ligadas que existem no vault. */
  stories: { id: string; title: string }[]
}

/** Todos os decks, em ordem alfabética. */
export function listDecks(index: Pick<VaultIndexPort, 'items' | 'cardCounts'>): DeckSummary[] {
  const counts = index.cardCounts()
  const titles = new Map(index.items('story').map(({ value }) => [value.id, value.title]))
  const { compare } = new Intl.Collator('pt-BR', { numeric: true })
  return index
    .items('deck')
    .map(({ path, value }) => ({
      id: value.id,
      name: value.name,
      cards: counts.get(path) ?? 0,
      stories: value.stories.flatMap((id) => {
        const title = titles.get(id)
        return title === undefined ? [] : [{ id, title }]
      }),
    }))
    .sort((a, b) => compare(a.name, b.name))
}
