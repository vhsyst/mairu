import { describe, expect, it } from 'vitest'
import type { HistoryEvent, Rating } from '../history/history-event'
import { mergeHistory } from '../history/merge-history'
import { DEFAULT_REVIEW_SETTINGS } from '../vaults/vault'
import { buildDailyQueue } from './daily-queue'
import { createScheduler } from './schedule'
import { studyDayOf } from './study-day'

const scheduler = await createScheduler(DEFAULT_REVIEW_SETTINGS)
const { dayStart } = DEFAULT_REVIEW_SETTINGS

const CREATED = '2026-12-01T10:00:00-03:00'
let lastId = 0
const answer = (card: string, rating: Rating, at: string): HistoryEvent => ({
  id: `event-${++lastId}`,
  type: 'review',
  card,
  rating,
  at,
})

/** Os ids de cada fila, calculados do histórico como o app fará. */
function queueAt(
  now: string,
  events: HistoryEvent[],
  cards: (string | { id: string; created: string })[],
  newPerDay = 10,
) {
  const reviews = mergeHistory([events]).filter((event) => event.type === 'review')
  const queue = buildDailyQueue(
    cards.map((card) => {
      const { id, created } = typeof card === 'string' ? { id: card, created: CREATED } : card
      return { id, created, schedule: scheduler.scheduleOf(reviews.filter((review) => review.card === id)) }
    }),
    { today: studyDayOf(now, dayStart), newPerDay },
  )
  const ids = (list: { id: string }[]) => list.map(({ id }) => id)
  return { reviewAgain: ids(queue.reviewAgain), due: ids(queue.due), new: ids(queue.new) }
}

const EMPTY = { reviewAgain: [], due: [], new: [] }

describe('deck of the day', () => {
  it('RN-19: has the cards that are overdue or due today, and not the ones due later', () => {
    const events = [answer('a', 3, '2026-12-01T10:00:00-03:00')]
    const due = scheduler.scheduleOf(events.filter((event) => event.type === 'review'))
    // Vence no dia 6, às 4h39: já aparece no começo do dia de estudo, antes do horário exato.
    expect(due?.dueDay).toBe('2026-12-06')
    expect(queueAt('2026-12-06T03:59:00-03:00', events, ['a'])).toEqual(EMPTY)
    expect(queueAt('2026-12-06T04:00:00-03:00', events, ['a'])).toEqual({ ...EMPTY, due: ['a'] })
    expect(queueAt('2026-12-20T10:00:00-03:00', events, ['a'])).toEqual({ ...EMPTY, due: ['a'] })
  })

  it('shows the most overdue first, whatever the order of the cards', () => {
    const events = [
      answer('late', 3, '2026-12-01T10:00:00-03:00'),
      answer('later', 3, '2026-12-02T10:00:00-03:00'),
      answer('tie', 3, '2026-12-02T10:00:00-03:00'),
    ]
    const now = '2026-12-20T10:00:00-03:00'
    expect(queueAt(now, events, ['tie', 'later', 'late']).due).toEqual(['late', 'later', 'tie'])
    expect(queueAt(now, events, ['late', 'later', 'tie']).due).toEqual(['late', 'later', 'tie'])
  })

  it('RN-20: starts with 10 new cards per day, the oldest first', () => {
    const cards = Array.from({ length: 12 }, (_, index) => ({
      id: `card-${index}`,
      created: `2026-12-${String(28 - index)}T10:00:00-03:00`,
    }))
    const queue = queueAt('2026-12-28T12:00:00-03:00', [], cards, DEFAULT_REVIEW_SETTINGS.newPerDay)
    expect(queue.new).toHaveLength(10)
    expect(queue.new[0]).toBe('card-11')
  })

  it('RN-20: compares the creation dates as instants', () => {
    const cards = [
      { id: 'second', created: '2026-12-28T01:00:00-03:00' },
      { id: 'first', created: '2026-12-28T12:00:00+09:00' },
    ]
    expect(queueAt('2026-12-28T12:00:00-03:00', [], cards).new).toEqual(['first', 'second'])
  })

  it('RN-20: new cards answered today use the limit, even when skipped', () => {
    const cards = ['a', 'b', 'c', 'd']
    const events = [answer('a', 3, '2026-12-28T10:00:00-03:00'), answer('b', 1, '2026-12-28T10:01:00-03:00')]
    const later = '2026-12-28T11:00:00-03:00'
    expect(queueAt(later, events, cards, 3)).toEqual({ reviewAgain: ['b'], due: [], new: ['c'] })
    // O limite pode ter diminuído depois das respostas.
    expect(queueAt(later, events, cards, 1).new).toEqual([])
    expect(queueAt('2026-12-29T10:00:00-03:00', events, cards, 3).new).toEqual(['c', 'd'])
  })

  it('RN-20: reviewing an old card does not use the limit of new cards', () => {
    const events = [answer('a', 3, '2026-12-01T10:00:00-03:00'), answer('a', 3, '2026-12-28T10:00:00-03:00')]
    expect(queueAt('2026-12-28T11:00:00-03:00', events, ['a', 'b'], 1).new).toEqual(['b'])
  })

  it('RN-20: undoing the first answer makes the card new again', () => {
    const first = answer('a', 3, '2026-12-28T10:00:00-03:00')
    const undo: HistoryEvent = { id: 'undo', type: 'undo', target: first.id, at: '2026-12-28T10:00:05-03:00' }
    expect(queueAt('2026-12-28T11:00:00-03:00', [first], ['a', 'b'], 1).new).toEqual([])
    expect(queueAt('2026-12-28T11:00:00-03:00', [first, undo], ['a', 'b'], 1).new).toEqual(['a'])
  })

  it('RN-22: at 1 a.m. the limit of the day before still counts', () => {
    const events = [answer('a', 3, '2026-12-28T23:00:00-03:00')]
    expect(queueAt('2026-12-29T01:00:00-03:00', events, ['a', 'b'], 1).new).toEqual([])
    expect(queueAt('2026-12-29T04:00:00-03:00', events, ['a', 'b'], 1).new).toEqual(['b'])
  })
})

describe('"Rever hoje"', () => {
  const skipped = [answer('a', 3, '2026-12-01T10:00:00-03:00'), answer('a', 1, '2026-12-28T10:00:00-03:00')]

  it('RN-24: a skipped card leaves the deck of the day and enters it', () => {
    expect(queueAt('2026-12-28T09:00:00-03:00', skipped.slice(0, 1), ['a'])).toEqual({ ...EMPTY, due: ['a'] })
    expect(queueAt('2026-12-28T10:01:00-03:00', skipped, ['a'])).toEqual({ ...EMPTY, reviewAgain: ['a'] })
  })

  it.each([2, 3, 4] as const)('RN-25, RN-27, RN-28: rating %i removes the card for the rest of the day', (rating) => {
    const events = [...skipped, answer('a', rating, '2026-12-28T10:10:00-03:00')]
    expect(queueAt('2026-12-28T10:11:00-03:00', events, ['a'])).toEqual(EMPTY)
    expect(queueAt('2026-12-29T03:59:00-03:00', events, ['a'])).toEqual(EMPTY)
  })

  it('RN-25: skipping again keeps the card there, at the end', () => {
    const events = [
      answer('a', 1, '2026-12-28T10:00:00-03:00'),
      answer('b', 1, '2026-12-28T10:01:00-03:00'),
      answer('a', 1, '2026-12-28T10:02:00-03:00'),
    ]
    expect(queueAt('2026-12-28T10:01:30-03:00', events.slice(0, 2), ['a', 'b']).reviewAgain).toEqual(['a', 'b'])
    expect(queueAt('2026-12-28T10:03:00-03:00', events, ['a', 'b']).reviewAgain).toEqual(['b', 'a'])
  })

  it('RN-29: is still pending on the following days, and never in both queues', () => {
    for (const now of ['2026-12-29T01:00:00-03:00', '2026-12-29T10:00:00-03:00', '2027-02-01T10:00:00-03:00']) {
      expect(queueAt(now, skipped, ['a'])).toEqual({ ...EMPTY, reviewAgain: ['a'] })
    }
  })

  it('RN-27, RN-29: a card answered on the day after only comes back on the next study day', () => {
    // Respondido à 1h do dia 30, que ainda é o dia de estudo 29.
    const events = [...skipped, answer('a', 2, '2026-12-30T01:00:00-03:00')]
    expect(queueAt('2026-12-30T03:59:00-03:00', events, ['a'])).toEqual(EMPTY)
    expect(queueAt('2026-12-30T04:00:00-03:00', events, ['a'])).toEqual({ ...EMPTY, due: ['a'] })
  })
})
