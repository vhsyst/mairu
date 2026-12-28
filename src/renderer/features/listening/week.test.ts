import { expect, it } from 'vitest'
import { minutesByDay } from './week'

it('RN-40, RN-43: adds up the sessions of each day, from Monday to Sunday', () => {
  const week = minutesByDay('2026-12-28', [
    { date: '2027-01-04', minutes: 5 },
    { date: '2027-01-03', minutes: 20 },
    { date: '2026-12-28', minutes: 30 },
    { date: '2026-12-28', minutes: 15 },
    { date: '2026-12-27', minutes: 60 },
  ])
  expect(week.map(({ day }) => day)).toEqual([
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
    '2027-01-03',
  ])
  expect(week.map(({ minutes }) => minutes)).toEqual([45, 0, 0, 0, 0, 0, 20])
})
