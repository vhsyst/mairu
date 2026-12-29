import { expect, it } from 'vitest'
import { changeFontSize, DEFAULT_FONT_SIZE, isFontSize } from './font-size'

it('RF-14: grows and shrinks up to a limit, and goes back to the default', () => {
  expect(changeFontSize(DEFAULT_FONT_SIZE, 'increase')).toBe(22)
  expect(changeFontSize(DEFAULT_FONT_SIZE, 'decrease')).toBe(18)
  expect(changeFontSize(32, 'increase')).toBe(32)
  expect(changeFontSize(16, 'decrease')).toBe(16)
  expect(changeFontSize(30, 'reset')).toBe(20)
})

it('refuses a size outside the limits', () => {
  expect([16, 20, 32].every(isFontSize)).toBe(true)
  expect([15, 33, Number.NaN, '20', null].some(isFontSize)).toBe(false)
})
