import { describe, expect, it } from 'vitest'
import { findSessionFlaw, type ListeningSession, sumMinutes } from './listening-session'

const TODAY = '2026-12-28'
const VALID: ListeningSession = {
  id: 'aaaaaaaaaaaa',
  date: TODAY,
  title: 'Podcast',
  link: null,
  minutes: 35,
  comprehension: 3,
  notes: '',
}
const flawOf = (change: Partial<ListeningSession>) => findSessionFlaw({ ...VALID, ...change }, TODAY)

describe('findSessionFlaw', () => {
  it('RN-37: needs a title or a link, and the notes are optional', () => {
    expect(flawOf({})).toBeNull()
    expect(flawOf({ title: null, link: 'https://exemplo.com' })).toBeNull()
    expect(flawOf({ title: null })).toBe('empty-session')
  })

  it.each([0, -1, 1.5, NaN, Infinity])('RN-37: refuses %d minutes', (minutes) => {
    expect(flawOf({ minutes })).toBe('invalid-minutes')
  })

  it('RN-37: the comprehension goes from 1 to 5', () => {
    for (const comprehension of [1, 2, 3, 4, 5]) expect(flawOf({ comprehension })).toBeNull()
    for (const comprehension of [0, 6, 2.5]) expect(flawOf({ comprehension })).toBe('invalid-comprehension')
  })

  it('RN-38: accepts a past date, but not a future or impossible one', () => {
    expect(flawOf({ date: '2025-01-01' })).toBeNull()
    expect(flawOf({ date: '2026-12-29' })).toBe('future-date')
    for (const date of ['', '2026-02-30', '28/12/2026']) expect(flawOf({ date })).toBe('invalid-date')
  })

  it('RN-44: only accepts web links', () => {
    expect(flawOf({ link: 'file:///etc/passwd' })).toBe('invalid-link')
  })
})

it('RN-40: every session of the period counts, even with the same content', () => {
  const sessions = ['2026-12-27', '2026-12-28', '2026-12-28', '2026-12-31', '2027-01-01'].map((date) => ({ ...VALID, date }))
  expect(sumMinutes(sessions, { start: '2026-12-28', end: '2026-12-31' })).toBe(3 * 35)
})
