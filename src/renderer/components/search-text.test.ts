import { expect, it } from 'vitest'
import { matchesSearch } from './search-text'

it('RN-63: ignores upper case, accents and spaces around the search', () => {
  expect(matchesSearch('Lição 1', 'licao')).toBe(true)
  expect(matchesSearch('licao', ' LIÇÃO ')).toBe(true)
  expect(matchesSearch('Verbos', '')).toBe(true)
  expect(matchesSearch('Verbos', 'lição')).toBe(false)
})

it('RN-63: keeps the Japanese marks that make another letter', () => {
  expect(matchesSearch('ひらがな', 'がな')).toBe(true)
  expect(matchesSearch('ひらがな', 'かな')).toBe(false)
})
