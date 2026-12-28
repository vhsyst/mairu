import { DefaultScheduler, Rating as FsrsRating } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import type { HistoryEvent, Rating, ReviewEvent } from '../history/history-event'
import { mergeHistory } from '../history/merge-history'
import { DEFAULT_REVIEW_SETTINGS } from '../vaults/vault'
import { createScheduler, type Schedule } from './schedule'

const scheduler = await createScheduler(DEFAULT_REVIEW_SETTINGS)

const review = (at: string, rating: Rating, id = at): ReviewEvent => ({ id, type: 'review', card: 'card', rating, at })

function scheduleOf(...reviews: ReviewEvent[]): Schedule {
  const schedule = scheduler.scheduleOf(reviews)
  if (!schedule) throw new Error('The card is new')
  return schedule
}

const daysUntilDue = ({ dueAt, lastReviewAt }: Schedule) => (Date.parse(dueAt) - Date.parse(lastReviewAt)) / 86_400_000

describe('createScheduler', () => {
  it('has no schedule for a card without reviews', () => {
    expect(scheduler.scheduleOf([])).toBeNull()
  })

  it('RN-16: maps the four actions to Again, Hard, Good and Easy', () => {
    expect([FsrsRating.Again, FsrsRating.Hard, FsrsRating.Good, FsrsRating.Easy]).toEqual([1, 2, 3, 4])

    const before = review('2026-12-01T10:00:00-03:00', 3)
    const days = ([1, 2, 3, 4] as const).map((rating) =>
      daysUntilDue(scheduleOf(before, review('2026-12-06T10:00:00-03:00', rating))),
    )
    expect(days).toEqual(days.toSorted((a, b) => a - b))
    expect(new Set(days).size).toBe(4)
  })

  it('RN-21: a higher retention brings the card back sooner', async () => {
    const strict = await createScheduler({ ...DEFAULT_REVIEW_SETTINGS, retention: 0.95 })
    const good = review('2026-12-28T10:00:00-03:00', 3)
    const strictDue = strict.scheduleOf([good])?.dueAt ?? ''
    expect(Date.parse(strictDue)).toBeLessThan(Date.parse(scheduleOf(good).dueAt))
  })

  it('RN-22: a review at 1 a.m. belongs to the day before', () => {
    expect(scheduleOf(review('2026-12-29T01:00:00-03:00', 1))).toEqual({
      dueAt: '2026-12-29T04:00:00.000-03:00',
      dueDay: '2026-12-29',
      firstReviewDay: '2026-12-28',
      lastReviewAt: '2026-12-29T01:00:00-03:00',
      lastRating: 1,
    })
  })

  it('RN-26: the short interval between a skip and the next answer reaches FSRS', () => {
    const start = review('2026-12-01T10:00:00-03:00', 3)
    const skip = review('2026-12-06T10:00:00-03:00', 1)
    const again = scheduleOf(start, skip, review('2026-12-06T10:10:00-03:00', 4))
    // Com poucos dias de diferença, os dois cairiam no intervalo mínimo do FSRS.
    const muchLater = scheduleOf(start, skip, review('2026-12-26T10:10:00-03:00', 4))
    const withoutSkip = scheduleOf(start, review('2026-12-06T10:10:00-03:00', 4))
    expect(daysUntilDue(again)).toBeLessThan(daysUntilDue(muchLater))
    expect(daysUntilDue(again)).toBeLessThan(daysUntilDue(withoutSkip))
  })

  it.each([1, 2, 3, 4] as const)('RN-27: is never due before the next study day, with rating %i', (rating) => {
    const skip = review('2026-12-28T04:00:00-03:00', 1)
    const { dueAt, dueDay } = scheduleOf(skip, review('2026-12-28T04:05:00-03:00', rating))
    expect(dueDay >= '2026-12-29').toBe(true)
    expect(Date.parse(dueAt)).toBeGreaterThanOrEqual(Date.parse('2026-12-29T04:00:00-03:00'))
  })

  it('RN-27: also holds for a new card that FSRS would bring back on the same day', async () => {
    const at = '2026-12-28T05:00:00-03:00'
    const fsrs = await DefaultScheduler({ learningSteps: ['10m'], relearningSteps: ['10m'], enableFuzz: false })
    const now = new Date(at)
    const { dueAt } = fsrs.review({ card: fsrs.newCard({ now }), grade: 2, now }).card
    expect(dueAt.getTime()).toBeLessThan(Date.parse('2026-12-29T04:00:00-03:00'))

    expect(scheduleOf(review(at, 2)).dueAt).toBe('2026-12-29T04:00:00.000-03:00')
  })

  it('RN-50: two devices get the same schedule, whatever file is read first', async () => {
    const desktop: HistoryEvent[] = [
      review('2026-12-01T10:00:00-03:00', 3, 'a'),
      review('2026-12-07T10:00:00-03:00', 1, 'b'),
    ]
    const notebook: HistoryEvent[] = [
      review('2026-12-07T22:05:00+09:00', 3, 'c'),
      review('2026-12-09T22:05:00+09:00', 1, 'd'),
      { id: 'e', type: 'undo', target: 'd', at: '2026-12-09T22:06:00+09:00' },
    ]
    const other = await createScheduler(DEFAULT_REVIEW_SETTINGS)
    const reviews = (files: HistoryEvent[][]) => mergeHistory(files).filter((event) => event.type === 'review')

    const schedule = scheduleOf(...reviews([desktop, notebook]))
    expect(schedule).toMatchObject({ lastReviewAt: '2026-12-07T22:05:00+09:00', lastRating: 3 })
    expect(other.scheduleOf(reviews([notebook, desktop]))).toEqual(schedule)
  })
})
