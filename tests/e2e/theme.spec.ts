import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ElectronApplication, expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { press, screenshot } from './window-actions.ts'

const LIGHT = 'rgb(244, 239, 252)'
const DARK = 'rgb(21, 7, 48)'

/** Vinte segundos de silêncio, em WAV de 8 bits. */
function createWav(): Buffer {
  const size = 20 * 8000
  const file = Buffer.alloc(44 + size, 128)
  file.write('RIFF', 0)
  file.writeUInt32LE(36 + size, 4)
  file.write('WAVEfmt ', 8)
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(1, 20)
  file.writeUInt16LE(1, 22)
  file.writeUInt32LE(8000, 24)
  file.writeUInt32LE(8000, 28)
  file.writeUInt16LE(1, 32)
  file.writeUInt16LE(8, 34)
  file.write('data', 36)
  file.writeUInt32LE(size, 40)
  return file
}

function createVault(root: string): void {
  const story = join(root, 'stories', 'lighthouse-ssssssssssss')
  mkdirSync(story, { recursive: true })
  mkdirSync(join(root, 'audio'))
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ format: 1, id: 'vvvvvvvvvvvv', name: 'Inglês', review }))
  writeFileSync(join(root, 'audio', 'story.wav'), createWav())
  const fields = 'id: ssssssssssss\ntitle: Lighthouse\naudio: audio/story.wav\ncreated: 2026-12-01T10:00:00-03:00'
  writeFileSync(join(story, 'story.md'), `---\n${fields}\n---\n\n<!-- part: paaaaaaaaaaa -->\n\nThe old man.\n`)
}

const pageColor = (window: Page) => window.evaluate('getComputedStyle(document.body).backgroundColor')
/** A cor que a janela mostra antes de a página carregar. */
const windowColor = (app: ElectronApplication) =>
  app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.getBackgroundColor().toLowerCase())

test('RF-42: keeps the chosen theme after a restart, with or without a vault', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-theme-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  const preferences = join(data, 'preferences.json')
  const recent = join(data, 'recent-vaults.json')
  mkdirSync(data)
  createVault(vault)
  writeFileSync(recent, JSON.stringify([{ path: vault, name: 'Inglês' }]))
  // Um arquivo danificado não impede o app de abrir.
  writeFileSync(preferences, '{"theme":')

  let { app, close } = await launchApp(packaged, data)
  try {
    let window = await app.firstWindow()
    const option = (name: string) => window.getByRole('radio', { name, exact: true })
    /** O idioma tem uma opção com o mesmo nome. */
    const theme = (name: string) => window.getByRole('group', { name: 'Tema' }).getByRole('radio', { name, exact: true })
    const reopen = async () => {
      await close()
      ;({ app, close } = await launchApp(packaged, data))
      window = await app.firstWindow()
    }

    // O idioma também voltou ao do computador, que aqui não importa.
    await window.evaluate(`window.mairu.language.change('pt-BR')`)
    await press(window, 'Ajustes')
    await expect(theme('Igual ao sistema')).toBeChecked()
    await option('Claro').check()
    await expect.poll(() => pageColor(window)).toBe(LIGHT)

    // Pelo teclado, e na hora.
    await window.keyboard.press('ArrowRight')
    await expect(option('Escuro')).toBeChecked()
    await expect.poll(() => pageColor(window)).toBe(DARK)
    await expect.poll(() => readFileSync(preferences, 'utf8')).toContain('"dark"')
    await screenshot(window, 'settings-dark')

    await reopen()
    expect(await windowColor(app)).toBe('#150730')
    await expect(window.getByRole('heading', { name: 'Bom estudo!' })).toBeVisible()
    expect(await pageColor(window)).toBe(DARK)

    // O botão do painel troca para o oposto do que está na tela.
    await press(window, 'Mudar para o tema claro')
    await expect(window.getByRole('button', { name: 'Mudar para o tema escuro' })).toBeFocused()
    await expect.poll(() => pageColor(window)).toBe(LIGHT)
    await expect.poll(() => readFileSync(preferences, 'utf8')).toContain('"light"')
    await reopen()
    expect(await windowColor(app)).toBe('#f4effc')
    await expect(window.getByRole('button', { name: 'Mudar para o tema escuro' })).toBeVisible()
    expect(await pageColor(window)).toBe(LIGHT)

    // Só os três valores são aceitos.
    const refused = window.evaluate(`window.mairu.theme.change('sepia')`)
    await expect(refused).rejects.toThrow('Tema inválido')
    expect(readFileSync(preferences, 'utf8')).toContain('"light"')

    // O tema é da máquina: continua sem nenhum vault aberto.
    await press(window, 'Mudar para o tema escuro')
    await expect.poll(() => readFileSync(preferences, 'utf8')).toContain('"dark"')
    writeFileSync(recent, '[]')
    await reopen()
    await expect(window.getByRole('heading', { name: 'Vamos começar?' })).toBeVisible()
    expect(await pageColor(window)).toBe(DARK)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})

test('RF-42: a theme change keeps the audio playing and the text being written', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-theme-story-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  createVault(vault)
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))
  writeFileSync(join(data, 'preferences.json'), '{"theme":"light","language":"pt-BR"}')

  const { app, close } = await launchApp(testInfo.project.name === 'packaged', data)
  try {
    const window = await app.firstWindow()
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1360, 900))
    await window.getByRole('button', { name: 'Ler', exact: true }).click()
    await window.getByRole('button', { name: 'Novo post-it' }).click()
    const field = window.getByRole('textbox', { name: 'Seu post-it, em Markdown' })
    await field.fill('Ainda não salvo')
    await window.getByRole('button', { name: /^Tocar/ }).click()
    const audio = (property: string) => window.evaluate<unknown>(`document.querySelector('audio').${property}`)
    await expect.poll(() => audio('currentTime')).toBeGreaterThan(0.2)

    // Como quando o tema do computador muda com o app aberto.
    await app.evaluate(({ nativeTheme }) => {
      nativeTheme.themeSource = 'dark'
    })
    await expect.poll(() => pageColor(window)).toBe(DARK)
    await expect.poll(() => windowColor(app)).toBe('#150730')
    expect(await audio('paused')).toBe(false)
    await expect(field).toHaveValue('Ainda não salvo')
  } finally {
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.destroy()).catch(() => undefined)
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
