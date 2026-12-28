import { describe, expect, it } from 'vitest'
import { nextDay, offsetOf, startOfStudyDay, studyDayOf } from './study-day'

describe('studyDayOf', () => {
  it.each([
    ['at 1 a.m., still the day before', '2026-12-29T01:00:00-03:00', '2026-12-28'],
    ['right before the day starts', '2026-12-29T03:59:59.999-03:00', '2026-12-28'],
    ['when the day starts', '2026-12-29T04:00:00-03:00', '2026-12-29'],
    ['late at night', '2026-12-29T23:59:00-03:00', '2026-12-29'],
    ['across a month and a year', '2027-01-01T01:00:00-03:00', '2026-12-31'],
    ['on a leap day', '2028-03-01T01:00:00-03:00', '2028-02-29'],
    ['in UTC', '2026-12-29T03:00:00Z', '2026-12-28'],
  ])('RN-22: %s', (_, at, day) => {
    expect(studyDayOf(at, '04:00')).toBe(day)
  })

  it('RN-22: follows the configured start of the day', () => {
    expect(studyDayOf('2026-12-29T00:00:00-03:00', '00:00')).toBe('2026-12-29')
    expect(studyDayOf('2026-12-29T05:29:00-03:00', '05:30')).toBe('2026-12-28')
  })

  it('RN-50: uses the time zone written in the date', () => {
    // O mesmo instante, visto de dois lugares.
    expect(studyDayOf('2026-12-28T20:00:00-03:00', '04:00')).toBe('2026-12-28')
    expect(studyDayOf('2026-12-29T08:00:00+09:00', '04:00')).toBe('2026-12-29')
  })
})

it('finds the next day across a month and a year', () => {
  expect(nextDay('2026-12-31')).toBe('2027-01-01')
  expect(nextDay('2027-02-28')).toBe('2027-03-01')
})

it('starts the study day in the given time zone', () => {
  expect(startOfStudyDay('2026-12-29', '04:00', -180)).toEqual(new Date('2026-12-29T04:00:00-03:00'))
  expect(startOfStudyDay('2026-12-29', '04:30', 330)).toEqual(new Date('2026-12-29T04:30:00+05:30'))
})

it.each([
  ['2026-12-29T04:00:00-03:30', -210],
  ['2026-12-29T04:00:00+05:30', 330],
  ['2026-12-29T04:00:00Z', 0],
])('reads the offset of %s', (at, offset) => {
  expect(offsetOf(at)).toBe(offset)
})
