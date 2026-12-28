import { describe, expect, it } from 'vitest'
import type { HistoryEvent, Rating, ReviewEvent, UndoEvent } from './history-event'
import { mergeHistory } from './merge-history'

const review = (id: string, at: string, rating: Rating = 3): ReviewEvent => ({
  id,
  type: 'review',
  card: 'card',
  rating,
  at,
})
const undo = (id: string, target: string, at: string): UndoEvent => ({ id, type: 'undo', target, at })
const ids = (files: HistoryEvent[][]) => mergeHistory(files).map(({ id }) => id)

function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items]
  return items.flatMap((item, index) => permutations(items.toSpliced(index, 1)).map((rest) => [item, ...rest]))
}

describe('mergeHistory', () => {
  it('RN-51: counts the reviews of two devices in chronological order, across time zones', () => {
    // Como texto, a ordem seria a contrária.
    const first = review('b', '2026-12-28T12:00:00+09:00')
    const second = review('a', '2026-12-28T01:00:00-03:00')
    expect(mergeHistory([[second], [first]])).toEqual([first, second])
  })

  it('RN-50: gives the same result for any reading order', () => {
    const files: HistoryEvent[][] = [
      [review('a', '2026-12-28T10:00:00-03:00'), review('b', '2026-12-28T23:30:00-03:00', 1)],
      // O mesmo instante de "a", em outro fuso, e uma cópia de "b".
      [review('c', '2026-12-28T13:00:00Z'), review('b', '2026-12-28T23:30:00-03:00', 1)],
      // Desfaz uma revisão de outro arquivo.
      [undo('d', 'b', '2026-12-29T11:31:00+09:00'), review('e', '2026-12-29T08:00:00+09:00')],
      // Mesmo id com conteúdos diferentes.
      [review('e', '2026-12-28T20:00:00-03:00', 4), review('f', '2026-12-28T09:59:59.999-03:00')],
    ]
    const expected = mergeHistory(files)
    expect(expected.map(({ id }) => id)).toEqual(['f', 'a', 'c', 'e'])
    for (const order of permutations(files)) {
      expect(mergeHistory(order)).toEqual(expected)
      expect(mergeHistory(order.map((events) => events.toReversed()))).toEqual(expected)
    }
  })

  it('of two events with the same id, keeps the earliest', () => {
    const early = review('a', '2026-12-28T10:00:00-03:00', 1)
    const late = review('a', '2026-12-28T11:00:00-03:00', 4)
    expect(mergeHistory([[late], [early]])).toEqual([early])
    expect(mergeHistory([[early], [late]])).toEqual([early])
  })

  it('RN-49: an undo cancels only its review, even if dated before it', () => {
    const at = '2026-12-28T10:00:00-03:00'
    expect(ids([[undo('u', 'b', '2026-12-28T09:00:00-03:00')], [review('a', at), review('b', at)]])).toEqual(['a'])
  })

  it('an undo does not cancel another undo nor other events', () => {
    const at = '2026-12-28T10:00:00-03:00'
    const started: HistoryEvent = { id: 's', type: 'story_started', story: 'story', at }
    expect(ids([[review('a', at), undo('u', 'a', at), undo('v', 'u', at), started, undo('w', 's', at)]])).toEqual(['s'])
  })

  it('does not change the lists it receives', () => {
    const events = [review('b', '2026-12-28T11:00:00Z'), review('a', '2026-12-28T10:00:00Z')]
    const copy = structuredClone(events)
    mergeHistory([events])
    expect(events).toEqual(copy)
  })
})
