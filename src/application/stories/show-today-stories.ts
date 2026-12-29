import { recommendStory } from '../../domain/stories/recommendation'
import { currentStudyDay } from '../review/current-study-day'
import { type StoriesIndex, type StorySummary, studiedStories, summaryOf } from './list-stories'

export interface TodayStories {
  /** `null` se o vault não tem histórias. */
  recommended: StorySummary | null
  /** Todas as demais, na ordem da lista. */
  others: StorySummary[]
}

/** A história recomendada, sempre calculada e nunca guardada, e as demais (RN-07, RF-03, RF-04). */
export function showTodayStories(deps: { index: StoriesIndex; dayStart: string; now: () => Date }): TodayStories {
  const stories = studiedStories(deps.index)
  const recommended = recommendStory(stories, currentStudyDay(deps.now(), deps.dayStart), deps.dayStart)
  return {
    recommended: recommended && summaryOf(recommended),
    others: stories.filter((story) => story !== recommended).map(summaryOf),
  }
}
