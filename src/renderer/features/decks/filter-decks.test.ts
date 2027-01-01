import { expect, it } from 'vitest'
import { ALL_DECKS, filterCards, filterDecks, storiesOf } from './filter-decks'

const [train, water] = [
  { id: 'train', title: 'Night Train' },
  { id: 'water', title: 'Água' },
]
const deck = (name: string, stories: { id: string; title: string }[] = []) => ({ id: name, name, cards: 0, stories })
const decks = [deck('Lição 1', [train]), deck('Lição 2', [train, water]), deck('Verbs')]
const names = (filter: Partial<typeof ALL_DECKS>) =>
  filterDecks(decks, { ...ALL_DECKS, ...filter }).map(({ name }) => name)

it('RF-05, RN-63: filters the decks by name and by linked story, together', () => {
  expect(names({})).toEqual(['Lição 1', 'Lição 2', 'Verbs'])
  expect(names({ search: 'licao' })).toEqual(['Lição 1', 'Lição 2'])
  expect(names({ storyId: 'water' })).toEqual(['Lição 2'])
  expect(names({ search: 'verbs', storyId: 'water' })).toEqual([])
})

it('offers each story that has a deck once, by title', () => {
  expect(storiesOf(decks)).toEqual([water, train])
})

it('RN-63: filters the cards by front and back, and keeps their positions', () => {
  const card = (front: string, back: string) => ({ id: front, revision: '', front, back, audio: null, clip: null, clipIgnored: false })
  const cards = [card('climb', 'subir'), card('lesson', 'Lição'), card('fall', 'cair')]
  const positions = (search: string) => filterCards(cards, search).map(({ position }) => position)
  expect(positions('')).toEqual([1, 2, 3])
  expect(positions('LICAO')).toEqual([2])
  expect(positions('fall')).toEqual([3])
  expect(positions('xyz')).toEqual([])
})
