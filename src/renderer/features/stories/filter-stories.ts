import type { StorySummary } from '../../../shared/ipc'
import { matchesSearch } from '../../components/search-text'

export interface StoriesFilter {
  search: string
  /** `null` mostra todas. */
  status: StorySummary['status'] | null
}

export const ALL_STORIES: StoriesFilter = { search: '', status: null }

export const filterStories = (stories: StorySummary[], { search, status }: StoriesFilter) =>
  stories.filter((story) => (status === null || story.status === status) && matchesSearch(story.title, search))
