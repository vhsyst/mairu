import { expect, it } from 'vitest'
import { isBlankCard } from './card'

it('RN-34: accepts a card with only text or only audio, and refuses one with neither', () => {
  expect(isBlankCard({ front: 'He climbed.', hasAudio: false })).toBe(false)
  expect(isBlankCard({ front: ' ', hasAudio: true })).toBe(false)
  expect(isBlankCard({ front: ' \n', hasAudio: false })).toBe(true)
})
