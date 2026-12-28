import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ElectronApplication, expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'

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

/** Só com Tab e Enter, como quem não usa o mouse (RNF-08). */
async function press(window: Page, name: string): Promise<void> {
  const target = window.getByRole('button', { name, exact: true })
  await expect(target).toBeEnabled()
  for (let step = 0; step < 40; step++) {
    if ((await target.and(window.locator(':focus')).count()) > 0) return window.keyboard.press('Enter')
    await window.keyboard.press('Tab')
  }
  throw new Error(`O Tab não chega a “${name}”`)
}

async function screenshot(window: Page, name: string): Promise<void> {
  const folder = process.env['MAIRU_SCREENSHOTS']
  if (folder) await window.screenshot({ path: join(folder, `${name}.png`) })
}

const noSidewaysScroll = (window: Page) =>
  expect
    .poll(() => window.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
    .toBe(0)

test('RF-22, RF-24, RF-25, RN-15, RN-35: manages decks and cards with the keyboard', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-decks-'))
  const [data, vault, trash] = ['data', 'vault', 'trash'].map((name) => join(folder, name)) as [string, string, string]
  for (const path of [data, vault, trash]) mkdirSync(path)
  const audio = join(folder, 'climb.mp3')
  writeFileSync(audio, 'sound')

  const { app, close } = await launchApp(testInfo.project.name === 'packaged', data)
  try {
    const window = await app.firstWindow()
    await replaceSystem(app, vault, trash)
    await window.getByRole('button', { name: 'Criar vault' }).click()
    await window.getByLabel('Nome').fill('Inglês')
    await window.getByRole('button', { name: 'Escolher pasta' }).click()
    await expect(window.getByText(vault)).toBeVisible()
    await window.getByRole('button', { name: 'Criar', exact: true }).click()
    await expect(window.getByRole('heading', { name: 'Deck do dia' })).toBeVisible()
    await replaceSystem(app, audio, trash)

    // Daqui em diante, só o teclado.
    await press(window, 'Ver decks')
    await press(window, 'Novo deck')
    await expect(window.getByLabel('Nome')).toBeFocused()
    await window.keyboard.press('Enter')
    await expect(window.getByRole('alert')).toHaveText('Escreva um nome para o deck.')
    await window.keyboard.type('Verbs')
    await window.keyboard.press('Enter')
    await expect(window.getByRole('heading', { name: 'Verbs' })).toBeVisible()

    await press(window, 'Novo card')
    await expect(window.getByRole('textbox', { name: 'Frente' })).toBeFocused()
    await window.keyboard.type('He **climbed** the stairs.')
    await window.keyboard.press('Tab')
    await window.keyboard.type('Ele subiu as escadas.')
    await press(window, 'Escolher áudio')
    await expect(window.getByText('Áudio: climb.mp3')).toBeVisible()
    await screenshot(window, 'card-form')
    await press(window, 'Criar card')
    await expect(window.getByText('1 card criado')).toBeVisible()
    await expect(window.getByRole('textbox', { name: 'Frente' })).toBeFocused()
    await expect(window.getByRole('textbox', { name: 'Frente' })).toHaveValue('')
    await window.keyboard.type('fall')
    await window.keyboard.press('Control+Enter')
    await expect(window.getByText('2 cards criados')).toBeVisible()
    await window.keyboard.press('Escape')
    await expect(window.getByRole('dialog')).toHaveCount(0)
    await expect(window.getByRole('button', { name: 'Novo card' })).toBeFocused()

    const cards = window.getByRole('list', { name: 'Cards' }).getByRole('listitem')
    await expect(cards).toHaveCount(2)
    await expect(cards.first().locator('strong')).toHaveText('climbed')
    await expect(cards.first()).toContainText('Ele subiu as escadas.')
    await expect(cards.first()).toContainText(/climb-[0-9a-f]{8}\.mp3/)
    await screenshot(window, 'deck')

    await press(window, 'Editar card 2')
    await expect(window.getByRole('textbox', { name: 'Frente' })).toHaveValue('fall')
    await window.keyboard.press('Control+A')
    await window.keyboard.type('to fall')
    await window.keyboard.press('Control+Enter')
    await expect(cards.nth(1)).toContainText('to fall')

    await press(window, 'Editar card 1')
    await press(window, 'Remover áudio')
    await expect(window.getByText('Sem áudio (opcional)')).toBeVisible()
    await expect(window.getByRole('button', { name: 'Escolher áudio' })).toBeFocused()
    await press(window, 'Cancelar')
    await expect(cards.first()).toContainText(/climb-[0-9a-f]{8}\.mp3/)

    // Uma mudança por fora aparece ao voltar para a janela.
    const [deckFolder] = readdirSync(join(vault, 'decks')) as [string]
    writeFileSync(
      join(vault, 'decks', deckFolder, 'cards', 'aaaaaaaaaaaa.md'),
      '---\nid: aaaaaaaaaaaa\ncreated: 2020-01-01T10:00:00-03:00\n---\n\nold card\n',
    )
    await app.evaluate(({ app, BrowserWindow }) => {
      app.emit('browser-window-focus', {}, BrowserWindow.getAllWindows()[0])
    })
    await expect(cards).toHaveCount(3)
    await expect(cards.first()).toContainText('old card')

    // RNF-06: a janela mais estreita.
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(480, 700))
    await noSidewaysScroll(window)
    await screenshot(window, 'deck-narrow')

    await press(window, 'Excluir card 2')
    await expect(window.getByRole('button', { name: 'Cancelar' })).toBeFocused()
    await press(window, 'Excluir')
    await expect(cards).toHaveCount(2)
    await expect(window.getByRole('button', { name: 'Novo card' })).toBeFocused()
    expect(readdirSync(join(vault, 'audio'))).toEqual([])

    await press(window, 'Excluir deck')
    await expect(window.getByRole('dialog')).toContainText('2 cards')
    await screenshot(window, 'delete-deck-narrow')
    await press(window, 'Excluir')
    await expect(window.getByText('Nenhum deck ainda')).toBeVisible()
    await noSidewaysScroll(window)
    expect(readdirSync(join(vault, 'decks'))).toEqual([])
    expect(readdirSync(trash)).toHaveLength(3)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
