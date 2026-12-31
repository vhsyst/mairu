import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { saveNotesVisibility } from '../../application/notes/notes-visibility'
import { saveFontSize } from '../../application/stories/font-size'
import { loadInstallationId } from './installation-id'
import { PreferencesFile } from './preferences-file'
import { ReadingSettingsFile } from './reading-settings-file'
import { RecentVaultsFile } from './recent-vaults-file'

let folder: string
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-app-data-'))
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

describe('installation id', () => {
  it('stays the same on one computer', async () => {
    const id = await loadInstallationId(folder, 'DESKTOP')
    expect(id).toMatch(/^[a-z0-9]{12}$/)
    expect(await loadInstallationId(folder, 'DESKTOP')).toBe(id)
  })

  it('RNF-15: is another one when the data folder is copied to another computer', async () => {
    const desktop = await loadInstallationId(folder, 'DESKTOP')
    const laptop = await loadInstallationId(folder, 'LAPTOP')
    expect(laptop).not.toBe(desktop)
    expect(await loadInstallationId(folder, 'DESKTOP')).toBe(desktop)
  })

  it.each(['{"ids":', '{"ids":{"DESKTOP":"../x"}}', '[]'])('keeps a copy of a damaged file: %s', async (text) => {
    const path = join(folder, 'installation.json')
    writeFileSync(path, text)
    const id = await loadInstallationId(folder, 'DESKTOP')
    expect(id).toMatch(/^[a-z0-9]{12}$/)
    expect(readFileSync(`${path}.damaged`, 'utf8')).toBe(text)
    expect(await loadInstallationId(folder, 'DESKTOP')).toBe(id)
  })
})

describe('recent vaults', () => {
  const english = () => ({ path: join(folder, 'english'), name: 'Inglês' })
  const french = () => ({ path: join(folder, 'french'), name: 'Francês' })

  it('RN-46: remembers the last used vault after a restart', async () => {
    const recent = new RecentVaultsFile(folder)
    await Promise.all([recent.add(english()), recent.add(french())])
    expect(await new RecentVaultsFile(folder).list()).toEqual([french(), english()])
    await recent.remove(french().path)
    expect(await new RecentVaultsFile(folder).list()).toEqual([english()])
  })

  it('starts an empty list and keeps a copy when the file is damaged', async () => {
    const path = join(folder, 'recent-vaults.json')
    writeFileSync(path, '[{"path":"relative","name":"x"}]')
    expect(await new RecentVaultsFile(folder).list()).toEqual([])
    expect(existsSync(`${path}.damaged`)).toBe(true)
  })
})

describe('reading settings', () => {
  it('RF-14: remembers the font size after a restart, and applies fast changes in order', async () => {
    const settings = new ReadingSettingsFile(folder)
    expect(await settings.read()).toEqual({ fontSize: 20, notesVisible: true })
    const grow = () => settings.update((current) => ({ ...current, fontSize: current.fontSize + 2 }))
    await Promise.all([grow(), grow()])
    expect(await new ReadingSettingsFile(folder).read()).toEqual({ fontSize: 24, notesVisible: true })
  })

  it('RF-20: remembers the hidden notes, and a file from an older version keeps its font size', async () => {
    writeFileSync(join(folder, 'reading.json'), '{"fontSize":24}')
    const settings = new ReadingSettingsFile(folder)
    expect(await settings.read()).toEqual({ fontSize: 24, notesVisible: true })
    await saveNotesVisibility(settings, false)
    await saveFontSize(settings, 'increase')
    expect(await new ReadingSettingsFile(folder).read()).toEqual({ fontSize: 26, notesVisible: false })
  })

  it('goes back to the default and keeps a copy when the file is damaged', async () => {
    const path = join(folder, 'reading.json')
    writeFileSync(path, '{"fontSize":900}')
    expect(await new ReadingSettingsFile(folder).read()).toEqual({ fontSize: 20, notesVisible: true })
    expect(existsSync(`${path}.damaged`)).toBe(true)
  })
})

describe('preferences', () => {
  const path = () => join(folder, 'preferences.json')

  it('RF-42: follows the system until a theme is chosen, and remembers it after a restart', async () => {
    const preferences = new PreferencesFile(folder)
    expect(await preferences.readTheme()).toBe('system')
    await Promise.all([preferences.saveTheme('light'), preferences.saveTheme('dark')])
    expect(await new PreferencesFile(folder).readTheme()).toBe('dark')
  })

  it('RF-42: keeps the other preferences when the theme changes', async () => {
    writeFileSync(path(), '{"language":"pt-BR","theme":"dark"}')
    await new PreferencesFile(folder).saveTheme('light')
    expect(JSON.parse(readFileSync(path(), 'utf8'))).toEqual({ language: 'pt-BR', theme: 'light' })
  })

  it('RN-57: remembers the language, and a theme chosen at the same time does not erase it', async () => {
    const preferences = new PreferencesFile(folder)
    expect(await preferences.readLanguage()).toBe('system')
    await Promise.all([preferences.saveLanguage('en'), preferences.saveTheme('dark')])
    const reopened = new PreferencesFile(folder)
    expect(await reopened.readLanguage()).toBe('en')
    expect(await reopened.readTheme()).toBe('dark')
  })

  it('RN-57: follows the system with an unknown language, without touching the file', async () => {
    const text = '{"language":"klingon"}'
    writeFileSync(path(), text)
    expect(await new PreferencesFile(folder).readLanguage()).toBe('system')
    expect(readFileSync(path(), 'utf8')).toBe(text)
  })

  it('RF-42: follows the system with an unknown theme, without touching the file', async () => {
    const text = '{"theme":"sepia"}'
    writeFileSync(path(), text)
    expect(await new PreferencesFile(folder).readTheme()).toBe('system')
    expect(readFileSync(path(), 'utf8')).toBe(text)
  })

  it.each(['{"theme":', '[]', ''])('RF-42: follows the system with a damaged file, and saves again: %s', async (text) => {
    writeFileSync(path(), text)
    const preferences = new PreferencesFile(folder)
    expect(await preferences.readTheme()).toBe('system')
    expect(readFileSync(`${path()}.damaged`, 'utf8')).toBe(text)
    await preferences.saveTheme('dark')
    expect(await preferences.readTheme()).toBe('dark')
  })
})
