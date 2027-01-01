import { expect, it } from 'vitest'
import { matchTranslations } from './match-translations'

const parts = [
  { text: 'One.', translation: '' },
  { text: 'Two.', translation: 'Dois.' },
]

it('RN-64: puts each pasted passage beside a part, in order', () => {
  expect(matchTranslations(parts, 'Um.\n\nDois.')).toEqual([
    { text: 'One.', translation: 'Um.', replaces: false },
    { text: 'Two.', translation: 'Dois.', replaces: false },
  ])
})

it('shows the part without a translation, the passage without a part and what will be replaced', () => {
  expect(matchTranslations(parts, 'Um.')[1]).toEqual({ text: 'Two.', translation: null, replaces: false })
  expect(matchTranslations(parts, 'Um.\n\nDuas.\n\nTrês.').slice(1)).toEqual([
    { text: 'Two.', translation: 'Duas.', replaces: true },
    { text: null, translation: 'Três.', replaces: false },
  ])
})
