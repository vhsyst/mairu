import { expect, it } from 'vitest'
import { formatDateTime } from './date-time'

it.each([
  [-180, '2026-12-31T23:30:05.120-03:00'],
  [0, '2027-01-01T02:30:05.120+00:00'],
  [330, '2027-01-01T08:00:05.120+05:30'],
  [-210, '2026-12-31T23:00:05.120-03:30'],
])('writes the local time with an offset of %i minutes', (offset, expected) => {
  const date = new Date('2027-01-01T02:30:05.120Z')
  expect(formatDateTime(date, offset)).toBe(expected)
  expect(Date.parse(expected)).toBe(date.getTime())
})
