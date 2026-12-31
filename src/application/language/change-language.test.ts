import { expect, it } from 'vitest'
import type { LanguageChoice } from '../../domain/language/language'
import { changeLanguage, loadLanguage } from './change-language'

const failure = () => Promise.reject(new Error('disk failure'))

function setup() {
  const steps: string[] = []
  return {
    steps,
    display: { apply: (language: LanguageChoice) => void steps.push(`apply ${language}`) },
    saveLanguage: async (language: LanguageChoice) => void steps.push(`save ${language}`),
  }
}

it('RN-57: applies the language before saving it, and keeps it applied when saving fails', async () => {
  const { steps, display, saveLanguage } = setup()
  expect(await changeLanguage('en', display, { saveLanguage })).toBe(true)
  expect(await changeLanguage('system', display, { saveLanguage: failure })).toBe(false)
  expect(steps).toEqual(['apply en', 'save en', 'apply system'])
})

it.each(['klingon', '', null])('RN-57: refuses anything but a language of the interface: %j', async (value) => {
  const { steps, display, saveLanguage } = setup()
  await expect(changeLanguage(value, display, { saveLanguage })).rejects.toThrow('Idioma inválido')
  expect(steps).toEqual([])
})

it('RN-57: follows the system when the preferences cannot be read', async () => {
  expect(await loadLanguage({ readLanguage: async () => 'en' })).toBe('en')
  expect(await loadLanguage({ readLanguage: failure })).toBe('system')
})
