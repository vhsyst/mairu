import { expect, it } from 'vitest'
import { isBlankCard } from './card'

it('RN-34: accepts a card with only text or only audio, and refuses one with neither', () => {
  expect(isBlankCard({ front: 'He climbed.', audio: null })).toBe(false)
  expect(isBlankCard({ front: ' ', audio: 'audio/climb.mp3' })).toBe(false)
  expect(isBlankCard({ front: ' \n', audio: null })).toBe(true)
})
