import { describe, expect, it } from 'vitest'
import type { StoryHistoryEvent } from '../history/history-event'
import { progressOf, rereadDayOf } from './progress'

const PARTS = [{ id: 'one' }, { id: 'two' }, { id: 'three' }]
type Step = [StoryHistoryEvent['type'], part?: string]

/** Um evento por dia, às 10h, a partir de 1º de dezembro. */
const history = (...steps: Step[]) =>
  steps.map(([type, part], index) => {
    const at = `2026-12-${String(index + 1).padStart(2, '0')}T10:00:00-03:00`
    return { id: `e${index}`, type, story: 's', at, ...(part && { part }) } as StoryHistoryEvent
  })
const progress = (...steps: Step[]) => progressOf(PARTS, history(...steps))

describe('progressOf', () => {
  it('RN-02: a story without events is new, and starts at the first part', () => {
    expect(progress()).toEqual({
      status: 'new',
      read: [false, false, false],
      currentPart: 0,
      finishedAt: [],
      lastStudiedAt: null,
    })
  })

  it('RN-03: is being read after starting, or after the first part is read', () => {
    expect(progress(['story_started'])).toMatchObject({ status: 'reading', currentPart: 0 })
    expect(progress(['part_read', 'one'])).toMatchObject({ status: 'reading', currentPart: 1 })
  })

  it('RF-13: the current part is the first unread one, even with later parts read', () => {
    const steps: Step[] = [['part_read', 'one'], ['part_read', 'three'], ['part_read', 'two']]
    expect(progress(steps[0]!, steps[1]!)).toMatchObject({ read: [true, false, true], currentPart: 1 })
    expect(progress(...steps)).toMatchObject({ read: [true, true, true], currentPart: null })
    expect(progress(...steps, ['part_unread', 'one'])).toMatchObject({ currentPart: 0 })
  })

  it('RN-04: reading every part does not finish the story, and it can be finished before that', () => {
    expect(progress(['part_read', 'one'], ['part_read', 'two'], ['part_read', 'three']).status).toBe('reading')
    expect(progress(['part_read', 'one'], ['story_finished'])).toMatchObject({ status: 'finished', currentPart: 1 })
  })

  it('RN-05: reopening keeps the read parts and takes the conclusion back', () => {
    expect(progress(['part_read', 'one'], ['story_finished'], ['story_reopened'])).toMatchObject({
      status: 'reading',
      read: [true, false, false],
      finishedAt: [],
    })
  })

  it('RN-05: reading again clears the read parts and keeps the past conclusions', () => {
    const steps: Step[] = [['part_read', 'one'], ['story_finished'], ['story_reread']]
    expect(progress(...steps)).toMatchObject({
      status: 'reading',
      read: [false, false, false],
      finishedAt: ['2026-12-02T10:00:00-03:00'],
    })
    expect(progress(...steps, ['part_read', 'two'])).toMatchObject({ read: [false, true, false] })
  })

  it('RN-51: finishing on two machines counts once, and a late start does not reopen', () => {
    expect(progress(['story_finished'], ['story_finished'], ['story_started'], ['part_read', 'one'])).toMatchObject({
      status: 'finished',
      finishedAt: ['2026-12-01T10:00:00-03:00'],
      lastStudiedAt: '2026-12-04T10:00:00-03:00',
    })
  })

  it('ignores parts that are gone, and a part without an id is unread', () => {
    const events = history(['part_read', 'gone'], ['part_read', 'one'])
    expect(progressOf([{ id: null }, { id: 'one' }], events)).toMatchObject({ read: [false, true], currentPart: 0 })
  })
})

describe('rereadDayOf', () => {
  const finish: Step = ['story_finished']
  const again: Step = ['story_reread']

  it('RN-08: is due 7, 30 and 90 days after the last conclusion', () => {
    expect(rereadDayOf(progress(finish), '04:00')).toBe('2026-12-08')
    expect(rereadDayOf(progress(finish, again, finish), '04:00')).toBe('2027-01-02')
    expect(rereadDayOf(progress(finish, again, finish, again, finish), '04:00')).toBe('2027-03-05')
    expect(rereadDayOf(progress(finish, again, finish, again, finish, again, finish), '04:00')).toBe('2027-03-07')
  })

  it('RN-08: is not due while the story is not finished', () => {
    expect(rereadDayOf(progress(), '04:00')).toBeNull()
    expect(rereadDayOf(progress(finish, again), '04:00')).toBeNull()
  })

  it('RN-22: a story finished at 1 a.m. counts for the day before', () => {
    const events = [{ id: 'e', type: 'story_finished', story: 's', at: '2026-12-02T01:00:00-03:00' }] as const
    expect(rereadDayOf(progressOf(PARTS, events), '04:00')).toBe('2026-12-08')
  })
})
