import { expect, it } from 'vitest'
import type { Theme } from '../../domain/theme/theme'
import { changeTheme, loadTheme } from './change-theme'

const failure = () => Promise.reject(new Error('disk failure'))

function setup() {
  const steps: string[] = []
  return {
    steps,
    display: { apply: (theme: Theme) => void steps.push(`apply ${theme}`) },
    saveTheme: async (theme: Theme) => void steps.push(`save ${theme}`),
  }
}

it('RF-42: applies the theme before saving it, and keeps it applied when saving fails', async () => {
  const { steps, display, saveTheme } = setup()
  expect(await changeTheme('dark', display, { saveTheme })).toBe(true)
  expect(await changeTheme('light', display, { saveTheme: failure })).toBe(false)
  expect(steps).toEqual(['apply dark', 'save dark', 'apply light'])
})

it.each(['blue', '', null, { theme: 'dark' }])('RF-42: refuses anything but a theme: %j', async (value) => {
  const { steps, display, saveTheme } = setup()
  await expect(changeTheme(value, display, { saveTheme })).rejects.toThrow('Tema inválido')
  expect(steps).toEqual([])
})

it('RF-42: follows the system when the preferences cannot be read', async () => {
  expect(await loadTheme({ readTheme: async () => 'dark' })).toBe('dark')
  expect(await loadTheme({ readTheme: failure })).toBe('system')
})
