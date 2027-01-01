import { expect, it } from 'vitest'
import { formatClip, readClip } from './clip'

const AUDIO = 'audio/part 1-9f8e7d6c.mp3'

it('RN-68: writes the two times and the file, and reads them back', () => {
  const text = formatClip({ start: 12.4, end: 15.9 }, AUDIO)
  expect(text).toBe(`12.4-15.9 ${AUDIO}`)
  expect(readClip(text, AUDIO)).toEqual({ start: 12.4, end: 15.9 })
  expect(formatClip({ start: 0, end: 3.5000000000000004 }, AUDIO)).toBe(`0-3.5 ${AUDIO}`)
})

it('RN-70: ignores a clip of another audio, with no audio or that cannot be understood', () => {
  expect(readClip(`12.4-15.9 ${AUDIO}`, 'audio/other.mp3')).toBeNull()
  expect(readClip(`12.4-15.9 ${AUDIO}`, null)).toBeNull()
  for (const times of ['15.9-12.4', '3-3', '-1-3', 'a-b', '12.4', '1e3-2e3', '']) {
    expect(readClip(`${times} ${AUDIO}`, AUDIO), times).toBeNull()
  }
  expect(readClip(null, AUDIO)).toBeNull()
  expect(readClip('1-2', AUDIO)).toBeNull()
})

it('RN-70: never writes a clip that ends before it starts', () => {
  expect(formatClip({ start: 3, end: 2 }, AUDIO)).toBeNull()
  expect(formatClip({ start: 3, end: 3.04 }, AUDIO)).toBeNull()
  expect(formatClip({ start: -1, end: 2 }, AUDIO)).toBeNull()
  expect(formatClip({ start: 0, end: Infinity }, AUDIO)).toBeNull()
  expect(formatClip({ start: Number.NaN, end: 2 }, AUDIO)).toBeNull()
})
