import type { CardDetails, DeckSummary } from '../../../shared/ipc'
import { matchesSearch } from '../../components/search-text'

export interface DecksFilter {
  search: string
  /** `null` mostra todos, também os decks sem história. */
  storyId: string | null
}

export const ALL_DECKS: DecksFilter = { search: '', storyId: null }

/** As histórias que têm deck, em ordem alfabética, como a lista de decks. */
export function storiesOf(decks: DeckSummary[]): { id: string; title: string }[] {
  const { compare } = new Intl.Collator('pt-BR', { numeric: true })
  const titles = new Map(decks.flatMap(({ stories }) => stories.map(({ id, title }) => [id, title] as const)))
  return [...titles].map(([id, title]) => ({ id, title })).sort((a, b) => compare(a.title, b.title))
}

export const filterDecks = (decks: DeckSummary[], { search, storyId }: DecksFilter) =>
  decks.filter(
    ({ name, stories }) =>
      (storyId === null || stories.some(({ id }) => id === storyId)) && matchesSearch(name, search),
  )

/** Os cards com o texto na frente ou no verso. `position` continua sendo a do deck inteiro. */
export const filterCards = (cards: CardDetails[], search: string) =>
  cards
    .map((card, index) => ({ card, position: index + 1 }))
    .filter(({ card }) => matchesSearch(card.front, search) || matchesSearch(card.back, search))
