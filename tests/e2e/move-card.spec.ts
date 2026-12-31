import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { choose, press, screenshot, takePhotos } from './window-actions.ts'

const id = (name: string) => name.padEnd(12, '0')
const CREATED = '2026-12-01T10:00:00-03:00'

test('RN-62, RN-63: moves a card to another deck and back, with the keyboard', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-move-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  for (const path of [data, vault]) mkdirSync(path)
  const cardsIn = (deck: string) => {
    try {
      return readdirSync(join(vault, 'decks', id(deck), 'cards'))
    } catch {
      return []
    }
  }

  const { app, close } = await launchApp(testInfo.project.name === 'packaged', data)
  try {
    const window = await app.firstWindow()
    await app.evaluate(({ dialog }, vault) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [vault] })
    }, vault)
    await window.getByRole('button', { name: 'Criar vault' }).click()
    await window.getByLabel('Nome').fill('Inglês')
    await window.getByRole('button', { name: 'Escolher pasta' }).click()
    await expect(window.getByText(vault)).toBeVisible()
    await window.getByRole('button', { name: 'Criar', exact: true }).click()
    await expect(window.getByRole('heading', { name: 'Deck do dia' })).toBeVisible()

    const addDeck = (key: string, name: string) => {
      mkdirSync(join(vault, 'decks', id(key)), { recursive: true })
      writeFileSync(join(vault, 'decks', id(key), 'deck.md'), `---\nid: ${id(key)}\nname: ${name}\ncreated: ${CREATED}\n---\n`)
    }
    const refresh = () =>
      app.evaluate(({ app, BrowserWindow }) => {
        app.emit('browser-window-focus', {}, BrowserWindow.getAllWindows()[0])
      })
    addDeck('verbs', 'Verbs')
    mkdirSync(join(vault, 'decks', id('verbs'), 'cards'))
    for (const [index, front] of ['climb', 'fall', 'remember'].entries())
      writeFileSync(
        join(vault, 'decks', id('verbs'), 'cards', `${id(front)}.md`),
        `---\nid: ${id(front)}\ncreated: 2026-12-01T10:0${index}:00-03:00\n---\n\n${front}\n\n<!-- back -->\n\nverso\n`,
      )
    await refresh()
    await press(window, 'Ver decks')
    await window.getByRole('button', { name: /Verbs/ }).click()
    const cards = window.getByRole('list', { name: 'Cards' }).getByRole('listitem')
    const dialog = window.getByRole('dialog')
    await expect(cards).toHaveCount(3)

    // Sem outro deck. O Esc fecha e devolve o foco ao botão.
    await choose(window, 'Mais ações do card 2', 'Mover para…')
    await expect(dialog).toContainText('Não há outro deck neste vault.')
    await window.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(window.getByRole('button', { name: 'Mais ações do card 2' })).toBeFocused()

    // Com poucos decks, não há busca.
    addDeck('lesson', 'Lição 1')
    await refresh()
    await choose(window, 'Mais ações do card 2', 'Mover para…')
    await expect(dialog.getByRole('listitem')).toHaveCount(1)
    await expect(dialog.getByRole('searchbox')).toHaveCount(0)
    await window.keyboard.press('Escape')
    for (const number of [1, 2, 3, 4, 5, 6]) addDeck(`other${number}`, `Other ${number}`)
    await refresh()

    // O menu aberto, e o Esc fecha só ele.
    await press(window, 'Mais ações do card 2')
    await expect(window.getByRole('menuitem', { name: 'Mover para…' })).toBeFocused()
    await takePhotos(app, window, 'card-menu')
    await window.keyboard.press('Escape')
    await expect(window.getByRole('menu')).toHaveCount(0)

    await choose(window, 'Mais ações do card 2', 'Mover para…')
    await expect(dialog.getByRole('listitem')).toHaveCount(7)
    await expect(dialog.getByRole('searchbox', { name: 'Procurar deck' })).toBeFocused()
    await takePhotos(app, window, 'move-card')
    await window.keyboard.type('xyz')
    await expect(dialog).toContainText('Nenhum deck com “xyz”.')
    await window.keyboard.press('Control+A')
    await window.keyboard.type('LICAO')
    await expect(dialog.getByRole('listitem')).toHaveCount(1)
    const text = readFileSync(join(vault, 'decks', id('verbs'), 'cards', `${id('fall')}.md`), 'utf8')
    await window.keyboard.press('Tab')
    await window.keyboard.press('Enter')

    await expect(dialog).toHaveCount(0)
    await expect(window.getByText('Movido para “Lição 1”')).toBeVisible()
    await expect(cards).toHaveCount(2)
    expect(cardsIn('lesson')).toEqual([`${id('fall')}.md`])
    expect(cardsIn('verbs')).toHaveLength(2)
    expect(readFileSync(join(vault, 'decks', id('lesson'), 'cards', `${id('fall')}.md`), 'utf8')).toBe(text)
    await takePhotos(app, window, 'card-moved')

    await expect(window.getByRole('button', { name: 'Desfazer' })).toBeFocused()
    await window.keyboard.press('Enter')
    await expect(cards).toHaveCount(3)
    await expect(cards.nth(1)).toContainText('fall')
    await expect(window.getByRole('button', { name: 'Desfazer' })).toHaveCount(0)
    await expect(window.getByRole('button', { name: 'Novo card' })).toBeFocused()
    expect(cardsIn('lesson')).toEqual([])

    // A lateral cresce com a janela até 280, e o conteúdo, até 1152.
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setContentSize(1920, 1000))
    await expect.poll(() => window.evaluate('innerWidth')).toBe(1920)
    const [nav, header] = [window.getByRole('navigation'), window.locator('main > header')]
    await expect.poll(async () => (await nav.boundingBox())?.width).toBe(280)
    expect((await header.boundingBox())?.width).toBe(1152)
    const left = (await nav.boundingBox())!.x
    const end = (await header.boundingBox())!
    await screenshot(window, 'wide')
    expect(Math.abs(left - (1920 - end.x - end.width))).toBeLessThan(20)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
