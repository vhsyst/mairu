import { expect, it } from 'vitest'
import { DEFAULT_THEME, isTheme } from './theme'

it('RF-42: only accepts the three themes, and starts by following the system', () => {
  expect(['light', 'dark', 'system'].every(isTheme)).toBe(true)
  expect(['Dark', 'blue', '', null, undefined, 1, ['dark']].some(isTheme)).toBe(false)
  expect(DEFAULT_THEME).toBe('system')
})
