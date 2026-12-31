import { expect, it } from 'vitest'
import { isLanguageChoice, resolveLanguage } from './language'

it.each([
  [['pt-BR'], 'pt-BR'],
  [['pt-PT'], 'pt-BR'],
  [['pt_BR.UTF-8'], 'pt-BR'],
  [['en-GB', 'pt-BR'], 'en'],
  [['de-DE', 'pt-BR'], 'pt-BR'],
  [['es-419'], 'es'],
  [['ja_JP'], 'ja'],
  [['de-DE'], 'en'],
  [[], 'en'],
])('RN-57: with the languages %j of the system, the screen uses %s', (system, language) => {
  expect(resolveLanguage('system', system)).toBe(language)
})

it('RN-57: a chosen language does not depend on the system', () => {
  expect(resolveLanguage('en', ['pt-BR'])).toBe('en')
})

it('RN-57: only accepts the languages of the interface', () => {
  expect(['system', 'pt-BR', 'en', 'es', 'ja'].every(isLanguageChoice)).toBe(true)
  expect(['pt', 'klingon', '', null, { language: 'en' }].some(isLanguageChoice)).toBe(false)
})
