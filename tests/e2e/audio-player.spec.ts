import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ElectronApplication, expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'

const SAMPLE_RATE = 8000
const VAULT_SETTINGS = JSON.stringify({
  format: 1,
  id: 'vvvvvvvvvvvv',
  name: 'Inglês',
  review: { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null },
})

/** Um tom baixo, em WAV de 8 bits. */
function createWav(seconds: number): Buffer {
  const size = seconds * SAMPLE_RATE
  const file = Buffer.alloc(44 + size)
  file.write('RIFF', 0)
  file.writeUInt32LE(36 + size, 4)
  file.write('WAVEfmt ', 8)
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(1, 20)
  file.writeUInt16LE(1, 22)
  file.writeUInt32LE(SAMPLE_RATE, 24)
  file.writeUInt32LE(SAMPLE_RATE, 28)
  file.writeUInt16LE(1, 32)
  file.writeUInt16LE(8, 34)
  file.write('data', 36)
  file.writeUInt32LE(size, 40)
  for (let i = 0; i < size; i++) file[44 + i] = 128 + Math.round(4 * Math.sin((i * 2 * Math.PI * 440) / SAMPLE_RATE))
  return file
}

/** Um vault com um deck de `audios.length` cards, um para cada caminho. */
function createVault(root: string, audios: string[]): void {
  const cards = join(root, 'decks', 'verbs-dddddddddddd', 'cards')
  mkdirSync(cards, { recursive: true })
  mkdirSync(join(root, 'audio'))
  writeFileSync(join(root, 'mairu.json'), VAULT_SETTINGS)
  writeFileSync(
    join(root, 'decks', 'verbs-dddddddddddd', 'deck.md'),
    '---\nid: dddddddddddd\nname: Verbs\nstories: []\ncreated: 2020-01-01T10:00:00-03:00\n---\n',
  )
  audios.forEach((audio, index) => {
    const id = `c${String(index).padStart(11, '0')}`
    const created = `2020-01-01T10:${String(index).padStart(2, '0')}:00-03:00`
    writeFileSync(join(cards, `${id}.md`), `---\nid: ${id}\naudio: ${audio}\ncreated: ${created}\n---\n\ncard\n`)
  })
}

/** Lê uma propriedade do `<audio>` de um card. */
const read = (window: Page, card: number, property: string) =>
  window.evaluate<unknown>(`document.querySelectorAll('audio')[${card - 1}].${property}`)

const expectPaused = (window: Page, card: number, paused: boolean) =>
  expect.poll(() => read(window, card, 'paused')).toBe(paused)

async function screenshot(window: Page, name: string): Promise<void> {
  const folder = process.env['MAIRU_SCREENSHOTS']
  if (folder) await window.screenshot({ path: join(folder, `${name}.png`) })
}

async function withDeck(
  packaged: boolean,
  audios: string[],
  run: (window: Page, app: ElectronApplication, vault: string) => Promise<void>,
): Promise<void> {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-audio-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  createVault(vault, audios)
  writeFileSync(join(vault, 'audio', 'long one.wav'), createWav(60))
  writeFileSync(join(vault, 'audio', 'short.wav'), createWav(20))
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))
  const { app, close } = await launchApp(packaged, data)
  try {
    const window = await app.firstWindow()
    await window.getByRole('button', { name: 'Ver decks' }).click()
    await window.getByRole('button', { name: /Verbs/ }).click()
    await expect(window.getByRole('list', { name: 'Cards' })).toBeVisible()
    await run(window, app, vault)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}

test('RF-35, RF-36, RF-37, RN-36: plays the audio of the cards with the keyboard', async ({}, testInfo) => {
  const audios = ['audio/long one.wav', 'audio/short.wav', 'audio/missing.wav']
  await withDeck(testInfo.project.name === 'packaged', audios, async (window, app, vault) => {
    const play = (card: number) => window.getByRole('button', { name: `Tocar áudio do card ${card}` })
    const pause = (card: number) => window.getByRole('button', { name: `Pausar áudio do card ${card}` })
    const bar = window.getByRole('slider', { name: 'Posição do áudio do card 1' })

    // Tocar e pausar.
    await expect(window.getByText('0:00 / 1:00')).toBeVisible()
    await play(1).focus()
    await window.keyboard.press('Enter')
    await expect.poll(() => read(window, 1, 'currentTime')).toBeGreaterThan(0.2)
    await expect(pause(1)).toBeFocused()
    await window.keyboard.press('Enter')
    await expect(play(1)).toBeFocused()
    await expectPaused(window, 1, true)

    // Escolher o ponto, pelo teclado e pelo mouse.
    await window.keyboard.press('Tab')
    await expect(bar).toBeFocused()
    await window.keyboard.press('Home')
    await window.keyboard.press('ArrowRight')
    await window.keyboard.press('ArrowRight')
    await expect.poll(() => read(window, 1, 'currentTime')).toBe(2)
    await expect(bar).toHaveAttribute('aria-valuetext', '0:02 de 1:00')
    const box = (await bar.boundingBox())!
    await bar.click({ position: { x: box.width / 2, y: box.height / 2 } })
    await expect.poll(async () => Math.abs(Number(await read(window, 1, 'currentTime')) - 30)).toBeLessThan(1.5)

    // A velocidade vale para todos, sem mudar o tom.
    await window.keyboard.press('Tab')
    const speed = window.getByRole('combobox', { name: 'Velocidade do áudio do card 1' })
    await expect(speed).toBeFocused()
    expect(await speed.locator('option').allTextContents()).toEqual(
      ['0,5x', '0,75x', '1x', '1,25x', '1,5x', '1,75x', '2x'],
    )
    await speed.selectOption('1.5')
    for (const card of [1, 2]) {
      await expect.poll(() => read(window, card, 'playbackRate')).toBe(1.5)
      expect(await read(window, card, 'preservesPitch')).toBe(true)
    }

    // RN-36: só um por vez.
    await play(1).click()
    await expect(pause(1)).toBeVisible()
    await play(2).click()
    await expect(pause(2)).toBeVisible()
    await expect(play(1)).toBeVisible()
    await expectPaused(window, 1, true)
    await expectPaused(window, 2, false)
    await screenshot(window, 'player')

    // Um diálogo cobriria o botão de pausar.
    await window.getByRole('button', { name: 'Editar card 1' }).click()
    await expectPaused(window, 2, true)
    await window.keyboard.press('Escape')

    // O arquivo que falta avisa, e toca quando volta.
    const missing = window.getByRole('group', { name: 'áudio do card 3' })
    await play(3).click()
    await expect(missing.getByRole('alert')).toHaveText('Áudio não encontrado ou inválido.')

    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(480, 700))
    await expect
      .poll(() => window.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
      .toBe(0)
    await screenshot(window, 'player-narrow')

    renameSync(join(vault, 'audio', 'short.wav'), join(vault, 'audio', 'missing.wav'))
    await play(3).click()
    await expect.poll(() => read(window, 3, 'currentTime')).toBeGreaterThan(0.2)
    await expect(pause(3)).toBeVisible()
    await expect(missing.getByRole('alert')).toHaveCount(0)
    expect(await read(window, 3, 'playbackRate')).toBe(1.5)
  })
})

test('RF-35: only opens the audio files of the cards on the screen', async ({}, testInfo) => {
  const audios = Array.from({ length: 50 }, () => 'audio/short.wav')
  await withDeck(testInfo.project.name === 'packaged', audios, async (window) => {
    await expect.poll(() => read(window, 1, 'readyState')).toBeGreaterThan(0)
    expect(await read(window, 50, 'readyState')).toBe(0)
    await window.getByRole('button', { name: 'Tocar áudio do card 50' }).scrollIntoViewIfNeeded()
    await expect.poll(() => read(window, 50, 'readyState')).toBeGreaterThan(0)
  })
})
