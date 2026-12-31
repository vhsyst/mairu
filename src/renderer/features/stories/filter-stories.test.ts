import { expect, it } from 'vitest'
import type { StorySummary } from '../../../shared/ipc'
import { ALL_STORIES, filterStories } from './filter-stories'

const story = (title: string, status: StorySummary['status']): StorySummary => ({
  id: title,
  title,
  status,
  read: [false],
  currentPart: 0,
})
const stories = [story('Lição 1', 'new'), story('Lição 2', 'finished'), story('Night Train', 'reading')]
const titles = (filter: Partial<typeof ALL_STORIES>) =>
  filterStories(stories, { ...ALL_STORIES, ...filter }).map(({ title }) => title)

it('RF-05, RN-63: filters the stories by title and by status, together', () => {
  expect(titles({})).toEqual(['Lição 1', 'Lição 2', 'Night Train'])
  expect(titles({ search: ' LICAO ' })).toEqual(['Lição 1', 'Lição 2'])
  expect(titles({ status: 'reading' })).toEqual(['Night Train'])
  expect(titles({ search: 'licao', status: 'finished' })).toEqual(['Lição 2'])
  expect(titles({ search: 'night', status: 'new' })).toEqual([])
})
