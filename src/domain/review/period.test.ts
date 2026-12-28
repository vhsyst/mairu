import { describe, expect, it } from 'vitest'
import type { ReviewEvent } from '../history/history-event'
import { monthOf, weekOf } from './period'
import { countReviewedCards } from './reviewed-cards'

describe('RN-43: periods', () => {
  it('the week goes from Monday to Sunday, across months and years', () => {
    const week = { start: '2026-12-28', end: '2027-01-03' }
    for (const day of ['2026-12-28', '2026-12-31', '2027-01-03']) expect(weekOf(day)).toEqual(week)
    expect(weekOf('2026-12-27')).toEqual({ start: '2026-12-21', end: '2026-12-27' })
  })

  it('the month follows the calendar', () => {
    expect(monthOf('2026-12-28')).toEqual({ start: '2026-12-01', end: '2026-12-31' })
    expect(monthOf('2028-02-10')).toEqual({ start: '2028-02-01', end: '2028-02-29' })
  })
})

describe('countReviewedCards', () => {
  const week = weekOf('2026-12-28')
  let id = 0
  const review = (card: string, at: string): ReviewEvent => ({ id: `e${id++}`, type: 'review', card, rating: 3, at })
  const count = (...reviews: ReviewEvent[]) => countReviewedCards(reviews, week, '04:00')

  it('RN-42: a card counts once a day, and again on another day', () => {
    const reviews = [
      review('a', '2026-12-28T10:00:00-03:00'),
      review('a', '2026-12-28T10:10:00-03:00'),
      review('b', '2026-12-28T10:00:00-03:00'),
      review('a', '2026-12-29T10:00:00-03:00'),
    ]
    expect(count(...reviews)).toBe(3)
  })

  it('RN-43: the day turns at 4 am, in the time zone of the review', () => {
    expect(count(review('a', '2026-12-28T03:59:59-03:00'))).toBe(0)
    expect(count(review('a', '2026-12-28T04:00:00-03:00'))).toBe(1)
    expect(count(review('a', '2027-01-04T03:59:59-03:00'))).toBe(1)
    expect(count(review('a', '2027-01-04T04:00:00-03:00'))).toBe(0)
  })
})
