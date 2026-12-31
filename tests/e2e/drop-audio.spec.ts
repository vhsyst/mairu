import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Locator, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { takePhotos } from './window-actions.ts'

/** Arrasta arquivos de verdade, com os seus caminhos, como o gerenciador de arquivos faz. */
async function createDragger(window: Page) {
  const session = await window.context().newCDPSession(window)
  const send = async (type: 'dragEnter' | 'dragOver' | 'drop', target: Locator, files: string[]) => {
    const box = await target.boundingBox()
    if (!box) throw new Error('O alvo não está na tela')
    await session.send('Input.dispatchDragEvent', {
      type,
      x: box.x + box.width / 2,
      y: box.y + box.height / 2,
      data: { items: [], files, dragOperationsMask: 1 },
    })
  }
  const hover = async (target: Locator, ...files: string[]) => {
    await target.scrollIntoViewIfNeeded()
    await send('dragEnter', target, files)
    await send('dragOver', target, files)
  }
  return {
    hover,
    /** O `dragCancel` do Chromium não avisa a página: este é o evento de quando o cursor sai da janela. */
    leave: (target: Locator) => target.dispatchEvent('dragleave'),
    drop: async (target: Locator, ...files: string[]) => {
      await hover(target, ...files)
      await send('drop', target, files)
    },
  }
}

test('F-03, RN-35: attaches the audio dropped on a story, a part or a card', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-drop-'))
  const [data, vault, album] = ['data', 'vault', 'album.mp3'].map((name) => join(folder, name)) as [string, string, string]
  for (const path of [data, vault, album]) mkdirSync(path)
  const makeFile = (name: string) => {
    writeFileSync(join(folder, name), `not really a sound: ${name}`)
    return join(folder, name)
  }
  const [wind, stairs, text] = [makeFile('wind.mp3'), makeFile('stairs.MP3'), makeFile('notes.txt')]
  const audios = () => (existsSync(join(vault, 'audio')) ? readdirSync(join(vault, 'audio')) : [])

  const { app, close } = await launchApp(testInfo.project.name === 'packaged', data)
  try {
    const window = await app.firstWindow()
    await app.evaluate(({ dialog }, chosen) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [chosen] })
    }, vault)
    const click = (name: string) => window.getByRole('button', { name, exact: true }).click()
    const { hover, leave, drop } = await createDragger(window)

    await click('Criar vault')
    await window.getByLabel('Nome').fill('Inglês')
    await click('Escolher pasta')
    await click('Criar')
    await click('Histórias')
    await click('Nova história')
    await window.getByLabel('Título').fill('The Lighthouse Keeper')
    await window.getByLabel('Texto da parte 1').fill('Nora climbed the stairs.')
    await click('Adicionar parte')
    await window.getByLabel('Texto da parte 2').fill('The wind was loud.')

    const field = (owner: string) => window.getByRole('group', { name: `Áudio ${owner}`, exact: true })
    const [ofStory, first, second] = [field('da história'), field('da parte 1'), field('da parte 2')]
    const alert = window.getByRole('alert')
    const place = await second.boundingBox()
    const outlineOf = (area: Locator) => area.locator('> svg').getAttribute('class')
    const quiet = await outlineOf(first)

    // Só a área sob o cursor convida a soltar, e nada sai do lugar.
    await hover(second, wind)
    await expect(second).toContainText('Solte para anexar')
    await expect(first).not.toContainText('Solte')
    expect(await outlineOf(first)).not.toBe(quiet)
    expect((await second.boundingBox())?.height).toBe(place?.height)
    await takePhotos(app, window, 'drop-audio')
    await leave(second)
    await expect(second).not.toContainText('Solte')
    await expect.poll(() => outlineOf(first)).toBe(quiet)

    await drop(second, wind)
    await expect(second).toContainText('Áudio: wind.mp3')
    expect((await second.boundingBox())?.height).toBe(place?.height)
    await takePhotos(app, window, 'drop-audio-chosen')
    await expect(first).toContainText('Arraste o áudio aqui')
    await expect(ofStory).toContainText('Arraste o áudio aqui')

    // Fora de uma área, nem mesmo sobre um campo de texto.
    const title = window.getByLabel('Título')
    await drop(title, stairs)
    await drop(window.getByRole('heading', { name: 'Nova história' }), stairs)
    await expect(title).toHaveValue('The Lighthouse Keeper')
    await expect.poll(() => outlineOf(first)).toBe(quiet)
    await expect(alert).toBeHidden()

    // O que não serve explica o motivo e não muda nada.
    for (const [files, message] of [
      [[text], 'Este tipo de arquivo não é aceito.'],
      [[album], 'e não uma pasta'],
      [[wind, stairs], 'Solte um arquivo por vez.'],
    ] as const) {
      await drop(second, ...files)
      await expect(alert).toContainText(message)
      await expect(second).toContainText('Áudio: wind.mp3')
    }

    await drop(first, stairs)
    await expect(first).toContainText('Áudio: stairs.MP3')
    await expect(alert).toBeHidden()
    expect(audios()).toEqual([])
    await click('Criar história')
    await expect(window.getByRole('heading', { name: 'The Lighthouse Keeper' })).toBeVisible()
    expect(audios().sort()).toEqual([expect.stringMatching(/^stairs-.+\.mp3$/), expect.stringMatching(/^wind-.+\.mp3$/)])

    // O conteúdo não é um som: o player avisa, e a tela continua de pé.
    const player = window.getByRole('group', { name: 'áudio da parte 2' })
    await player.getByRole('button', { name: /^Tocar/ }).click()
    await expect(player.getByRole('alert')).toHaveText('Áudio não encontrado ou inválido.')

    // A troca só vale ao salvar.
    await click('Mais ações da história')
    await window.getByRole('menuitem', { name: 'Editar história' }).click()
    await hover(second, stairs)
    await expect(second).toContainText('Solte para trocar')
    await drop(second, stairs)
    await expect(second).toContainText('Áudio: stairs.MP3')
    await click('Cancelar')
    await click('Sair sem salvar')
    await expect(window.getByRole('heading', { name: 'The Lighthouse Keeper' })).toBeVisible()
    expect(audios()).toHaveLength(2)

    await click('Decks')
    await click('Novo deck')
    await window.getByLabel('Nome').fill('Verbs')
    await window.keyboard.press('Enter')
    await click('Novo card')
    const ofCard = window.getByRole('group', { name: 'Áudio', exact: true })
    await drop(ofCard, text)
    await expect(alert).toContainText('Este tipo de arquivo não é aceito.')
    await drop(ofCard, wind)
    await expect(ofCard).toContainText('Áudio: wind.mp3')
    await expect(alert).toBeHidden()
    await hover(ofCard, stairs)
    await takePhotos(app, window, 'drop-audio-card')
    await leave(ofCard)
    await window.getByLabel('Frente').fill('wind')
    await click('Criar card')
    await expect(window.getByRole('group', { name: /áudio do card/ })).toBeVisible()
    expect(audios()).toHaveLength(2)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
