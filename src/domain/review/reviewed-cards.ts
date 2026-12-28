import type { ReviewEvent } from '../history/history-event'
import { isWithin, type Period } from './period'
import { studyDayOf } from './study-day'

/** Cards revisados no período. Cada um conta uma vez por dia de estudo, mesmo pulado e revisto (RN-42). */
export function countReviewedCards(reviews: readonly ReviewEvent[], period: Period, dayStart: string): number {
  const counted = new Set<string>()
  for (const { card, at } of reviews) {
    const day = studyDayOf(at, dayStart)
    if (isWithin(day, period)) counted.add(`${card} ${day}`)
  }
  return counted.size
}
