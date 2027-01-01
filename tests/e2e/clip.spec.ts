import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ElectronApplication, expect, type Page, test } from '@playwright/test'
import { createWav } from './create-wav.ts'
import { launchApp } from './launch-app.ts'
import { press, settled, takePhotos } from './window-actions.ts'

const CREATED = 'created: 2020-01-01T10:00:00-03:00'
const SETTINGS = JSON.stringify({
  format: 1,
  id: 'vvvvvvvvvvvv',
  name: 'Inglês',
  review: { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null },
})
const PART = 'audio/part.wav'

/** Um deck ligado a uma história com áudio. `cards` são as linhas de áudio de cada card. */
async function withDeck(
  packaged: boolean,
  cards: string[],
  run: (window: Page, app: ElectronApplication, cardsFolder: string) => Promise<void>,
): Promise<void> {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-clip-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  const story = join(vault, 'stories', 'tale-ssssssssssss')
  const deck = join(vault, 'decks', 'verbs-dddddddddddd')
  for (const path of [data, story, join(deck, 'cards'), join(vault, 'audio')]) mkdirSync(path, { recursive: true })
  writeFileSync(join(vault, 'mairu.json'), SETTINGS)
  writeFileSync(join(vault, PART), createWav(20))
  writeFileSync(
    join(story, 'story.md'),
    `---\nid: ssssssssssss\ntitle: The Lighthouse\n${CREATED}\n---\n\n<!-- part: pppppppppppp audio="${PART}" -->\n\nThe old man climbed.\n`,
  )
  writeFileSync(join(deck, 'deck.md'), `---\nid: dddddddddddd\nname: Verbs\nstories: [ssssssssssss]\n${CREATED}\n---\n`)
  cards.forEach((audio, index) => {
    const id = `c${String(index).padStart(11, '0')}`
    writeFileSync(join(deck, 'cards', `${id}.md`), `---\nid: ${id}\n${audio}\n${CREATED}\n---\n\ncard ${index + 1}\n`)
  })
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))
  const { app, close } = await launchApp(packaged, data)
  try {
    const window = await app.firstWindow()
    // Os players só leem o arquivo quando aparecem na janela.
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setContentSize(1360, 900))
    await window.getByRole('button', { name: 'Ver decks' }).click()
    await window.getByRole('button', { name: /Verbs/ }).click()
    await run(window, app, join(deck, 'cards'))
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}

const read = (window: Page, index: number, property: string) =>
  window.evaluate<unknown>(`document.querySelectorAll('audio')[${index}].${property}`)

/** Espera o áudio tocar e parar sozinho, e devolve o ponto em que parou. */
async function stopPoint(window: Page, index: number): Promise<number> {
  await expect.poll(() => read(window, index, 'paused')).toBe(false)
  await expect.poll(() => read(window, index, 'paused'), { timeout: 15_000 }).toBe(true)
  return Number(await read(window, index, 'currentTime'))
}

test('RN-68: marks a clip of a story audio by ear, and the card plays only it', async ({}, testInfo) => {
  await withDeck(testInfo.project.name === 'packaged', [], async (window, app, folder) => {
    await window.getByRole('button', { name: 'Novo card' }).click()
    const dialog = window.getByRole('dialog')
    await dialog.getByLabel('Frente').fill('climbed')
    await press(window, 'Usar trecho de um áudio')
    await dialog.getByRole('combobox', { name: 'Áudio de onde tirar o trecho' }).selectOption({ label: 'The Lighthouse: parte 1' })

    // Marca pelo ponto do player e ajusta aos poucos, só com o teclado.
    const bar = dialog.getByRole('slider', { name: 'Posição do áudio inteiro' })
    await expect(bar).toBeEnabled()
    await bar.focus()
    for (let step = 0; step < 2; step++) await window.keyboard.press('ArrowRight')
    await press(window, 'Marcar início')
    await bar.focus()
    await window.keyboard.press('ArrowLeft')
    await press(window, 'Marcar fim')
    await expect(dialog.getByRole('alert')).toHaveText('O fim do trecho precisa vir depois do início e dentro do áudio.')
    await expect(dialog.getByRole('button', { name: 'Ouvir trecho' })).toBeDisabled()
    await bar.focus()
    for (let step = 0; step < 4; step++) await window.keyboard.press('ArrowRight')
    await press(window, 'Marcar fim')
    for (let step = 0; step < 5; step++) await dialog.getByRole('button', { name: 'Fim 0,1 s depois' }).click()
    await expect(dialog.getByRole('group', { name: 'Início', exact: true })).toContainText('0:02,0')
    await expect(dialog.getByRole('group', { name: 'Fim', exact: true })).toContainText('0:05,5')

    await press(window, 'Ouvir trecho')
    const stopped = await stopPoint(window, 0)
    expect(stopped).toBeGreaterThanOrEqual(5.5)
    expect(stopped).toBeLessThanOrEqual(5.6)
    await settled(window, 'clip-form')
    await takePhotos(app, window, 'clip-form')

    await press(window, 'Criar card')
    await expect(dialog.getByText('1 card criado')).toBeVisible()
    await window.keyboard.press('Escape')
    const [file] = readdirSync(folder)
    expect(readFileSync(join(folder, file!), 'utf8')).toContain(`\naudio: ${PART}\nclip: 2-5.5 ${PART}\n`)

    await expect(window.getByText('0:00 / 0:03')).toBeVisible()
    await expect(window.getByText('Áudio: part.wav (trecho de 0:02,0 a 0:05,5)')).toBeVisible()
    await takePhotos(app, window, 'clip-deck')

    // Editar só o texto mantém o trecho, e removê-lo volta ao áudio inteiro.
    await window.getByRole('button', { name: 'Editar card 1' }).click()
    await expect(dialog.getByRole('group', { name: 'Fim', exact: true })).toContainText('0:05,5')
    await dialog.getByRole('button', { name: 'Remover trecho' }).click()
    await dialog.getByRole('button', { name: 'Salvar' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(window.getByText('0:00 / 0:20')).toBeVisible()
    expect(readFileSync(join(folder, file!), 'utf8')).not.toContain('clip')
  })
})

test('RN-68, RN-59: stops within 0.1 s of the end from 0.5x to 2x, and R starts the clip again', async ({}, testInfo) => {
  const cards = [`audio: ${PART}\nclip: 2-3.5 ${PART}`]
  await withDeck(testInfo.project.name === 'packaged', cards, async (window) => {
    const speed = window.getByRole('combobox', { name: 'Velocidade do áudio do card 1' })
    for (const rate of ['0.5', '0.75', '1', '1.25', '1.5', '1.75', '2']) {
      await speed.selectOption(rate)
      // Tocar de novo, depois de parar no fim, recomeça do início do trecho.
      await window.getByRole('button', { name: 'Tocar áudio do card 1' }).click()
      await expect.poll(() => read(window, 0, 'currentTime')).toBeLessThan(3)
      const stopped = await stopPoint(window, 0)
      expect(stopped, rate).toBeGreaterThanOrEqual(3.5)
      expect(stopped, rate).toBeLessThanOrEqual(3.6)
    }
    await expect(window.getByText('0:01 / 0:01')).toBeVisible()
    await window.getByRole('button', { name: 'Tocar áudio do card 1' }).focus()
    await window.keyboard.press('r')
    await expect.poll(() => read(window, 0, 'currentTime')).toBeLessThan(3)
    expect(await stopPoint(window, 0)).toBeGreaterThanOrEqual(3.5)
  })
})

test('RN-70: plays the whole audio with no clip or one that is not valid, and the form warns', async ({}, testInfo) => {
  const cards = [
    `audio: ${PART}`,
    `audio: ${PART}\nclip: 2-3 audio/other.wav`,
    `audio: ${PART}\nclip: 15-25 ${PART}`,
  ]
  await withDeck(testInfo.project.name === 'packaged', cards, async (window, _app, folder) => {
    await expect(window.getByText('0:00 / 0:20')).toHaveCount(3)
    await window.getByRole('button', { name: 'Tocar áudio do card 3' }).click()
    await expect.poll(() => read(window, 2, 'currentTime')).toBeGreaterThan(0.2)
    expect(Number(await read(window, 2, 'currentTime'))).toBeLessThan(10)

    for (const card of [2, 3]) {
      await window.getByRole('button', { name: `Editar card ${card}` }).click()
      const dialog = window.getByRole('dialog')
      await expect(dialog.getByRole('alert')).toContainText('O trecho gravado não vale para este áudio')
      await dialog.getByRole('button', { name: 'Salvar' }).click()
      await expect(dialog).toHaveCount(0)
    }
    // O app não corrige o arquivo sozinho.
    expect(readFileSync(join(folder, 'c00000000001.md'), 'utf8')).toContain('clip: 2-3 audio/other.wav')
  })
})
