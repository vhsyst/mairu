import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ElectronApplication, expect, type Page, test } from '@playwright/test'
import { createWav } from './create-wav.ts'
import { launchApp } from './launch-app.ts'
import { takePhotos } from './window-actions.ts'

const CREATED = 'created: 2020-01-01T10:00:00-03:00'
const PARTS = 6

/** Dois cards novos, um com áudio, e uma história ligada ao deck, com áudio geral e na segunda parte. */
function createVault(root: string): void {
  const deck = join(root, 'decks', 'verbs-dddddddddddd')
  const story = join(root, 'stories', 'the-keeper-ssssssssssss')
  for (const folder of [join(deck, 'cards'), story, join(root, 'audio')]) mkdirSync(folder, { recursive: true })
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ format: 1, id: 'vvvvvvvvvvvv', name: 'Inglês', review }))
  for (const name of ['card', 'story', 'part']) writeFileSync(join(root, 'audio', `${name}.wav`), createWav(30))
  writeFileSync(join(deck, 'deck.md'), `---\nid: dddddddddddd\nname: Verbs\nstories: [ssssssssssss]\n${CREATED}\n---\n`)
  const card = (id: string, front: string, fields = '') =>
    writeFileSync(join(deck, 'cards', `${id}.md`), `---\nid: ${id}\n${fields}${CREATED}\n---\n\n${front}\n\n<!-- back -->\n\nverso\n`)
  card('caaaaaaaaaaa', 'climb', 'audio: audio/card.wav\n')
  card('cbbbbbbbbbbb', 'fall')
  const parts = Array.from({ length: PARTS }, (_, index) => {
    const audio = index === 1 ? ' audio="audio/part.wav"' : ''
    return `<!-- part: paaaaaaaaaa${index}${audio} -->\n\n${'Nora climbed the narrow stairs. '.repeat(25)}\n`
  })
  const fields = `id: ssssssssssss\ntitle: The Keeper\naudio: audio/story.wav\n${CREATED}`
  writeFileSync(join(story, 'story.md'), `---\n${fields}\n---\n\n${parts.join('\n')}`)
}

async function withVault(
  packaged: boolean,
  run: (window: Page, vault: string, app: ElectronApplication) => Promise<void>,
): Promise<void> {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-shortcuts-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  createVault(vault)
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))
  const { app, close } = await launchApp(packaged, data)
  try {
    const window = await app.firstWindow()
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1360, 900))
    await run(window, vault, app)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}

const click = (window: Page, name: string) => window.getByRole('button', { name, exact: true }).click()

/** O arquivo que está tocando, ou `null`. */
const playing = (window: Page) =>
  window.evaluate<string | null>(
    `[...document.querySelectorAll('audio')].find((audio) => !audio.paused)?.src.match(/(\\w+)\\.wav/)[1] ?? null`,
  )
const expectPlaying = (window: Page, name: string | null) => expect.poll(() => playing(window)).toBe(name)

test('RN-14, RN-59 to RN-61: replays and edits the card in the middle of a review', async ({}, testInfo) => {
  await withVault(testInfo.project.name === 'packaged', async (window, vault, app) => {
    const { keyboard } = window
    const side = (name: 'Frente' | 'Verso') => window.getByRole('group', { name, exact: true })
    const dialog = window.getByRole('dialog')
    const history = () =>
      readdirSync(join(vault, 'history'), { recursive: true, encoding: 'utf8' })
        .filter((path) => path.endsWith('.jsonl'))
        .map((path) => readFileSync(join(vault, 'history', path), 'utf8'))

    await click(window, 'Revisar agora')
    await expect(side('Frente')).toHaveText('climb')
    await keyboard.press('r')
    await expectPlaying(window, 'card')
    // De novo, do início.
    await window.evaluate(`document.querySelector('audio').currentTime = 20`)
    await keyboard.press('R')
    await expect.poll(() => window.evaluate<number>(`document.querySelector('audio').currentTime`)).toBeLessThan(10)
    await expectPlaying(window, 'card')

    // Abrir a edição para o som, e o `e` não vai para o campo.
    await keyboard.press('Space')
    await expect(side('Verso')).toHaveText('verso')
    await keyboard.press('e')
    await expect(dialog).toContainText('Editar card')
    await expectPlaying(window, null)
    const front = dialog.getByLabel('Frente')
    await expect(front).toBeFocused()
    await expect(front).toHaveValue('climb')
    // Escrever não toca, não responde nem abre nada.
    await keyboard.press('Control+a')
    await keyboard.type('Remember 1234 ?')
    await expect(front).toHaveValue('Remember 1234 ?')
    await expectPlaying(window, null)
    await expect(dialog).toHaveCount(1)
    await keyboard.press('Control+z')
    await expect(front).not.toHaveValue('Remember 1234 ?')
    await front.fill('to climb')
    await takePhotos(app, window, 'review-edit')
    await keyboard.press('Control+Enter')
    await expect(dialog).toHaveCount(0)

    // O mesmo card, do mesmo lado, e nada foi respondido.
    await expect(side('Verso')).toHaveText('verso')
    await expect(window.getByText('to climb').first()).toBeVisible()
    await expect(window.getByText('0 de 2')).toBeVisible()
    await takePhotos(app, window, 'review-with-edit')
    await keyboard.press('3')
    await expect(side('Frente')).toHaveText('fall')
    await expect(window.getByText('1 de 2')).toBeVisible()
    const answered = history()

    // O novo card não tem áudio, e o do anterior não vale mais.
    await keyboard.press('r')
    await expect(window.locator('audio')).toHaveCount(0)
    // Cancelar mantém o progresso e o desfazer.
    await keyboard.press('e')
    await expect(dialog).toBeVisible()
    await keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(side('Frente')).toBeFocused()
    await expect(window.getByText('1 de 2')).toBeVisible()
    expect(history()).toEqual(answered)
    await keyboard.press('Control+z')
    await expect(side('Frente')).toHaveText('to climb')
    await expect(window.getByText('0 de 2')).toBeVisible()
  })
})

test('RN-59 to RN-61: works on a deck, on a story and when browsing', async ({}, testInfo) => {
  await withVault(testInfo.project.name === 'packaged', async (window, _vault, app) => {
    const { keyboard } = window
    const dialog = window.getByRole('dialog')

    // A lista de atalhos.
    await expect(window.getByRole('button', { name: 'Ver decks' })).toBeVisible()
    await keyboard.press('?')
    await expect(dialog).toContainText('Atalhos do teclado')
    await takePhotos(app, window, 'shortcuts')
    await keyboard.press('?')
    await expect(dialog).toHaveCount(1)
    await keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)

    // No deck, só com um card selecionado.
    await click(window, 'Decks')
    await window.getByRole('button', { name: /Verbs/ }).click()
    const cards = window.getByRole('list', { name: 'Cards' }).getByRole('listitem')
    await expect(cards).toHaveCount(2)
    await keyboard.press('e')
    await keyboard.press('r')
    await expect(dialog).toHaveCount(0)
    await expectPlaying(window, null)
    await cards.first().getByText('climb').click()
    await keyboard.press('r')
    await expectPlaying(window, 'card')
    await takePhotos(app, window, 'deck-selected')
    await cards.nth(1).getByText('fall').click()
    await keyboard.press('e')
    await expect(dialog.getByLabel('Frente')).toHaveValue('fall')
    await keyboard.press('Escape')
    await expect(cards.nth(1)).toBeFocused()

    // Sem parte atual, vale o áudio geral.
    await click(window, 'Histórias')
    await window.getByRole('button', { name: /The Keeper/ }).click()
    const parts = window.getByRole('list', { name: 'Partes' }).getByRole('listitem')
    await expect(parts).toHaveCount(PARTS)
    await keyboard.press('r')
    await expectPlaying(window, 'story')

    // Ao voltar da edição, a página está onde estava.
    await click(window, 'Começar')
    await window.getByRole('checkbox', { name: 'Parte 1: Marcar como lida' }).click()
    await expect(parts.nth(1)).toContainText('Você está aqui')
    await parts.nth(4).scrollIntoViewIfNeeded()
    const height = () => window.evaluate<number>('Math.round(scrollY)')
    const before = await height()
    expect(before).toBeGreaterThan(300)
    for (const leave of ['Cancelar', 'Salvar']) {
      await keyboard.press('e')
      await expect(window.getByLabel('Título')).toHaveValue('The Keeper')
      if (leave === 'Salvar') await window.getByLabel('Título').fill('The Remembered Keeper')
      await click(window, leave)
      await expect(window.getByRole('button', { name: 'Mais ações da história' })).toBeVisible()
      await expect.poll(async () => Math.abs((await height()) - before)).toBeLessThan(5)
    }
    // O último áudio usado saiu da tela com a edição: agora vale o da parte atual.
    await keyboard.press('r')
    await expectPlaying(window, 'part')

    // Ao folhear.
    await click(window, 'Folhear Verbs')
    await expect(window.getByText('1 de 2')).toBeVisible()
    await keyboard.press('r')
    await expectPlaying(window, 'card')
    await keyboard.press('ArrowRight')
    await expect(window.getByText('2 de 2')).toBeVisible()
    await keyboard.press('e')
    await dialog.getByLabel('Frente').fill('to fall')
    await takePhotos(app, window, 'browse-edit')
    await keyboard.press('Control+Enter')
    await expect(dialog).toHaveCount(0)
    await expect(window.getByRole('group', { name: 'Frente' })).toHaveText('to fall')
    await expect(window.getByText('2 de 2')).toBeVisible()
  })
})
