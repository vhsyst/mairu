import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ElectronApplication, expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { choose, press, screenshot } from './window-actions.ts'

/** As janelas de arquivos e a lixeira são do sistema: aqui, a lixeira é uma pasta do teste. */
async function replaceSystem(app: ElectronApplication, chosen: string, trash: string): Promise<void> {
  await app.evaluate(
    ({ dialog, shell }, { chosen, trash }) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [chosen] })
      shell.trashItem = async (path) => {
        const { renameSync } = process.getBuiltinModule('node:fs')
        const { basename, join } = process.getBuiltinModule('node:path')
        renameSync(path, join(trash, basename(path)))
      }
    },
    { chosen, trash },
  )
}

const noSidewaysScroll = (window: Page) =>
  expect
    .poll(() => window.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
    .toBe(0)

test('RF-06 to RF-10, RN-06, RN-11: manages stories in an empty vault with the keyboard', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-stories-'))
  const [data, vault, trash] = ['data', 'vault', 'trash'].map((name) => join(folder, name)) as [string, string, string]
  for (const path of [data, vault, trash]) mkdirSync(path)
  const audio = join(folder, 'lighthouse.mp3')
  writeFileSync(audio, 'sound')

  const { app, close } = await launchApp(testInfo.project.name === 'packaged', data)
  const resize = (width: number, height: number) =>
    app.evaluate(({ BrowserWindow }, size) => BrowserWindow.getAllWindows()[0]?.setSize(...size), [width, height] as [
      number,
      number,
    ])
  try {
    const window = await app.firstWindow()
    await resize(1360, 900)
    await replaceSystem(app, vault, trash)
    await press(window, 'Criar vault')
    await window.getByLabel('Nome').fill('Inglês')
    await press(window, 'Escolher pasta')
    await expect(window.getByText(vault)).toBeVisible()
    await press(window, 'Criar')
    await expect(window.getByRole('heading', { name: 'Deck do dia' })).toBeVisible()
    await replaceSystem(app, audio, trash)

    await press(window, 'Histórias')
    await expect(window.getByText('Nenhuma história ainda')).toBeVisible()
    await screenshot(window, 'stories-empty')
    await press(window, 'Nova história')
    await expect(window.getByLabel('Título')).toBeFocused()
    await window.keyboard.type('The Lighthouse Keeper')
    await window.keyboard.press('Control+Enter')
    await expect(window.getByRole('alert')).toContainText('Toda parte precisa de texto ou de áudio')

    await press(window, 'Escolher áudio da história')
    await expect(window.getByRole('alert')).toBeHidden()
    await expect(window.getByRole('group', { name: 'Áudio da história' })).toContainText('Áudio: lighthouse.mp3')

    // O texto dividido ocupa o lugar da parte em branco.
    await press(window, 'Dividir um texto')
    await expect(window.getByLabel('Texto inteiro')).toBeFocused()
    await window.getByLabel('Texto inteiro').fill('Nora **climbed** the stairs.\n\nThe wind was loud.\n\nA stranger came.')
    await expect(window.getByRole('dialog')).toContainText('Vai virar 3 partes.')
    await screenshot(window, 'story-split')
    await press(window, 'Adicionar ao fim')
    await expect(window.getByRole('dialog')).toHaveCount(0)
    const drafts = window.getByRole('textbox', { name: /^Texto da parte/ })
    await expect(drafts).toHaveCount(3)
    await expect(window.getByRole('button', { name: 'Adicionar parte' })).toBeFocused()

    // O foco acompanha a parte que muda de lugar.
    await press(window, 'Descer parte 1')
    await expect(drafts.nth(1)).toHaveValue('Nora **climbed** the stairs.')
    await expect(window.getByRole('button', { name: 'Descer parte 2' })).toBeFocused()
    await window.keyboard.press('Enter')
    await expect(window.getByRole('button', { name: 'Subir parte 3' })).toBeFocused()
    for (const position of [3, 2]) {
      await expect(window.getByRole('button', { name: `Subir parte ${position}` })).toBeFocused()
      await window.keyboard.press('Enter')
    }
    await expect(drafts.first()).toHaveValue('Nora **climbed** the stairs.')

    await press(window, 'Adicionar parte')
    await expect(drafts.nth(3)).toBeFocused()
    await window.keyboard.type('Extra.')
    await press(window, 'Excluir parte 4')
    await press(window, 'Excluir')
    await expect(drafts).toHaveCount(3)
    await press(window, 'Escolher áudio da parte 2')
    await expect(window.getByRole('group', { name: 'Áudio da parte 2' })).toContainText('Áudio: lighthouse.mp3')
    await screenshot(window, 'story-editor', true)
    await window.getByRole('radio', { name: 'Prévia' }).check()
    await expect(window.getByRole('main').locator('strong')).toHaveText('climbed')

    // Sair pela barra lateral ou fechar a janela não perde o texto.
    await press(window, 'Início')
    await expect(window.getByRole('dialog')).toContainText('Sair sem salvar?')
    await window.keyboard.press('Enter')
    await expect(window.getByRole('heading', { name: 'Nova história' })).toBeVisible()
    await app.evaluate(({ BrowserWindow, dialog }) => {
      dialog.showMessageBoxSync = () => {
        ;(globalThis as { asked?: boolean }).asked = true
        return 0
      }
      BrowserWindow.getAllWindows()[0]?.close()
    })
    await expect.poll(() => app.evaluate(() => (globalThis as { asked?: boolean }).asked)).toBe(true)
    await expect(window.getByRole('heading', { name: 'Nova história' })).toBeVisible()

    await press(window, 'Criar história')
    await expect(window.getByRole('heading', { name: 'The Lighthouse Keeper' })).toBeVisible()
    const parts = window.getByRole('list', { name: 'Partes' }).getByRole('listitem')
    await expect(parts).toHaveCount(3)
    await expect(parts.first().locator('strong')).toHaveText('climbed')
    await expect(window.getByRole('group', { name: 'áudio da história' })).toBeVisible()
    await expect(parts.nth(1).getByRole('group', { name: 'áudio da parte 2' })).toBeVisible()
    await screenshot(window, 'story', true)

    // Nenhum deck foi preciso, e o mesmo áudio foi copiado uma vez só.
    expect(existsSync(join(vault, 'decks'))).toBe(false)
    expect(readdirSync(join(vault, 'audio'))).toHaveLength(1)
    const [storyFolder] = readdirSync(join(vault, 'stories')) as [string]
    const readStory = () => readFileSync(join(vault, 'stories', storyFolder, 'story.md'), 'utf8')
    expect(storyFolder).toMatch(/^the-lighthouse-keeper-/)
    expect(readStory().match(/<!-- part: /g)).toHaveLength(3)

    await choose(window, 'Mais ações da história', 'Editar história')
    await window.getByLabel('Título').fill('The Keeper')
    await window.keyboard.press('Control+Enter')
    await expect(window.getByRole('heading', { name: 'The Keeper' })).toBeVisible()
    expect(readStory()).toContain('title: The Keeper')
    // Sem mudanças, cancelar não pergunta nada.
    await choose(window, 'Mais ações da história', 'Editar história')
    await press(window, 'Cancelar')
    await expect(window.getByRole('heading', { name: 'The Keeper' })).toBeVisible()

    await press(window, 'Voltar para as histórias')
    const card = window.getByRole('button', { name: /The Keeper/ })
    await expect(card).toContainText('Não iniciada')
    await expect(card).toContainText('0 de 3 partes lidas')
    // Os cards entram com uma animação.
    await window.evaluate('Promise.all(document.getAnimations().filter((a) => a.effect.getTiming().iterations === 1).map((a) => a.finished))')
    await screenshot(window, 'stories')

    // RNF-06: a janela mais estreita.
    await resize(480, 800)
    await noSidewaysScroll(window)
    await screenshot(window, 'stories-narrow')
    await card.click()
    await expect(parts).toHaveCount(3)
    await noSidewaysScroll(window)
    await choose(window, 'Mais ações da história', 'Editar história')
    await expect(window.getByLabel('Título')).toBeFocused()
    await noSidewaysScroll(window)
    await screenshot(window, 'story-editor-narrow')
    await press(window, 'Cancelar')

    await choose(window, 'Mais ações da história', 'Excluir história')
    await expect(window.getByRole('dialog')).toContainText('Os decks ligados a ela continuam existindo.')
    await press(window, 'Excluir')
    await expect(window.getByText('Nenhuma história ainda')).toBeVisible()
    expect(readdirSync(join(vault, 'stories'))).toEqual([])
    expect(readdirSync(join(vault, 'audio'))).toEqual([])
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
