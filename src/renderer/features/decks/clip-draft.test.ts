import { expect, it } from 'vitest'
import { clipOf, isClipValid, toMark } from './clip-draft'

const draft = (start: number | null, end: number | null) => ({ path: 'audio/part-1.mp3', start, end })

it('RN-68: with one mark, goes from the beginning or to the end, and with none uses the whole audio', () => {
  expect(clipOf(draft(12.4, 15.9), 20)).toEqual({ start: 12.4, end: 15.9 })
  expect(clipOf(draft(null, 3.5), 20)).toEqual({ start: 0, end: 3.5 })
  expect(clipOf(draft(12.4, null), 19.83)).toEqual({ start: 12.4, end: 19.9 })
  expect(clipOf(draft(null, null), 20)).toBeNull()
  expect(isClipValid({ start: 12.4, end: 19.9 }, 19.83)).toBe(true)
})

it('RN-70: refuses an end before the start or past the audio', () => {
  expect(isClipValid({ start: 3, end: 2 }, 20)).toBe(false)
  expect(isClipValid({ start: 3, end: 3 }, 20)).toBe(false)
  expect(isClipValid({ start: 3, end: 25 }, 20)).toBe(false)
  expect(isClipValid({ start: 3, end: 25 }, 0)).toBe(true)
})

it('keeps a mark in tenths and inside the audio', () => {
  expect([12.4377, -0.1, 30].map((seconds) => toMark(seconds, 20))).toEqual([12.4, 0, 20])
  expect(toMark(0.1 + 0.2, 20)).toBe(0.3)
})
