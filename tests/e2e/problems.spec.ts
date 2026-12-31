import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ElectronApplication, expect, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { press, takePhotos } from './window-actions.ts'

const SAMPLE = join(import.meta.dirname, '..', 'vaults', '0.1.0', 'vault')
const CARDS = 'decks/the-lighthouse-deck10000000/cards'
const CONFLICTED = `${CARDS}/card10000000.md`
const REPEATED = `${CARDS}/card20000000.md`
const COPY = 'decks/vazio-deck20000000/cards/card20000000.md'

/** Guarda os arquivos pedidos, em vez de abrir o gerenciador de arquivos. */
async function catchShownFiles(app: ElectronApplication): Promise<() => Promise<string[]>> {
  await app.evaluate(({ shell }) => {
    const shown: string[] = []
    Object.assign(globalThis, { shown })
    shell.showItemInFolder = (path) => void shown.push(path)
  })
  return () => app.evaluate(() => (globalThis as unknown as { shown: string[] }).shown)
}

/** O app procura mudanças feitas por fora quando a janela recebe o foco. */
const focus = (app: ElectronApplication) =>
  app.evaluate(({ app, BrowserWindow }) => {
    app.emit('browser-window-focus', {}, BrowserWindow.getAllWindows()[0])
  })

test('RF-52, RF-53, RN-52: lists the files with a problem until they are fixed', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-problems-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  cpSync(SAMPLE, vault, { recursive: true })
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))
  const good = readFileSync(join(vault, CONFLICTED), 'utf8')
  const conflict = `<<<<<<< HEAD\n${good}=======\n${good}>>>>>>> other\n`
  writeFileSync(join(vault, CONFLICTED), conflict)
  mkdirSync(join(vault, 'decks/vazio-deck20000000/cards'), { recursive: true })
  copyFileSync(join(vault, REPEATED), join(vault, COPY))

  const { app, close } = await launchApp(testInfo.project.name === 'packaged', data)
  try {
    const window = await app.firstWindow()
    const shown = await catchShownFiles(app)
    await expect(window.getByRole('heading', { name: '3 arquivos com problema' })).toBeVisible()
    await takePhotos(app, window, 'problems-dashboard')

    await press(window, 'Ver problemas')
    await expect(window.getByRole('heading', { name: 'Arquivos com problema' })).toBeFocused()
    const list = window.getByRole('region', { name: 'Arquivos com problema' })
    await expect(list.getByText('O git não conseguiu juntar', { exact: false })).toBeVisible()
    await expect(list.getByText('Outro arquivo tem o mesmo id', { exact: false })).toHaveCount(2)
    await takePhotos(app, window, 'problems-list')

    await press(window, `Abrir local de ${CONFLICTED}`)
    await expect.poll(shown).toEqual([join(vault, CONFLICTED)])
    // A tela não abre um caminho qualquer.
    expect(await window.evaluate("window.mairu.problems.openLocation('../data/recent-vaults.json')")).toBe(false)
    expect(await shown()).toHaveLength(1)

    // Sumiu depois de listado: o app avisa.
    rmSync(join(vault, COPY))
    await press(window, `Abrir local de ${COPY}`)
    await expect(list.getByText('Não foi possível abrir o local.', { exact: false })).toBeVisible()

    await focus(app)
    await expect(list.getByText('1 arquivo com problema')).toBeVisible()
    expect(readFileSync(join(vault, CONFLICTED), 'utf8')).toBe(conflict)
    writeFileSync(join(vault, CONFLICTED), good)
    await focus(app)
    await expect(list.getByText('Nenhum problema encontrado.')).toBeVisible()

    await press(window, 'Refazer o índice')
    await expect(list.getByText('Índice refeito.')).toBeVisible()
    await takePhotos(app, window, 'problems-none')

    await press(window, 'Início')
    await expect(window.getByRole('heading', { name: 'Bom estudo!' })).toBeVisible()
    await expect(window.getByRole('button', { name: 'Ver problemas' })).toHaveCount(0)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
