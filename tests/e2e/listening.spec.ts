import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'

const DECK = join('decks', 'verbs-dddddddddddd')

function createVault(root: string): void {
  mkdirSync(join(root, DECK, 'cards'), { recursive: true })
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ format: 1, id: 'vvvvvvvvvvvv', name: 'Inglês', review }))
  const created = 'created: 2020-01-01T10:00:00-03:00'
  writeFileSync(join(root, DECK, 'deck.md'), `---\nid: dddddddddddd\nname: Verbs\nstories: []\n${created}\n---\n`)
  writeFileSync(
    join(root, DECK, 'cards', 'cccccccccccc.md'),
    `---\nid: cccccccccccc\n${created}\n---\n\n[climb](https://exemplo.com/climb) [bad](mailto:a@b.c)\n`,
  )
}

/** Só com Tab e Enter, como quem não usa o mouse (RNF-08). */
async function press(window: Page, name: string, role: 'button' | 'link' = 'button'): Promise<void> {
  const target = window.getByRole(role, { name, exact: true })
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

test('RF-43, RF-44, RF-45, RN-44: records and manages MAR sessions with the keyboard', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-listening-'))
  const [data, vault, trash] = ['data', 'vault', 'trash'].map((name) => join(folder, name)) as [string, string, string]
  mkdirSync(data)
  mkdirSync(trash)
  createVault(vault)
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))

  const { app, close } = await launchApp(testInfo.project.name === 'packaged', data)
  try {
    const window = await app.firstWindow()
    // O navegador e a lixeira são do sistema: aqui, só guardam o que receberam.
    await app.evaluate(({ shell }, trash) => {
      const opened: string[] = []
      Object.assign(globalThis, { openedLinks: opened })
      shell.openExternal = async (url) => void opened.push(url)
      shell.trashItem = async (path) => {
        const { renameSync } = process.getBuiltinModule('node:fs')
        const { basename, join } = process.getBuiltinModule('node:path')
        renameSync(path, join(trash, basename(path)))
      }
    }, trash)
    const openedLinks = () => app.evaluate(() => (globalThis as unknown as { openedLinks: string[] }).openedLinks)
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(480, 700))

    const entry = window.getByRole('region', { name: 'MAR' })
    await expect(entry).toContainText('Esta semana: 0 min e 0 cards revisados')

    // RNF-14: sem sair da tela inicial.
    await press(window, 'Registrar sessão de MAR')
    await expect(window.getByLabel('Título')).toBeFocused()
    await window.keyboard.press('Enter')
    await expect(window.getByRole('alert')).toHaveText('Escreva um título ou um link.')
    await window.keyboard.type('Podcast sobre faróis')
    await window.keyboard.press('Tab')
    await window.keyboard.type('https://exemplo.com/episodio')
    await window.keyboard.press('Tab')
    await window.keyboard.type('95')
    await expect(window.getByLabel('Data')).toHaveValue(/^\d{4}-\d{2}-\d{2}$/)
    await window.getByRole('radio', { name: '1' }).focus()
    await window.keyboard.press('ArrowRight')
    await window.keyboard.press('ArrowRight')
    await expect(window.getByRole('radio', { name: '3' })).toBeChecked()
    await screenshot(window, 'session-form-narrow')
    await window.keyboard.press('Enter')
    await expect(window.getByRole('dialog')).toHaveCount(0)
    await expect(entry).toContainText('Esta semana: 1 h 35 min e 0 cards revisados')
    await expect(window.getByRole('button', { name: 'Registrar sessão de MAR' })).toBeFocused()
    await screenshot(window, 'listening-entry-narrow')

    await press(window, 'Ver sessões')
    const sessions = window.getByRole('list', { name: 'Sessões de MAR' }).getByRole('listitem')
    await expect(sessions).toHaveCount(1)
    await expect(sessions.first()).toContainText('1 h 35 min · Compreensão 3 de 5')
    await expect(window.getByRole('region', { name: 'Este mês' })).toContainText('1 h 35 min')
    await expect
      .poll(() => window.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
      .toBe(0)
    await screenshot(window, 'listening-narrow')

    await press(window, 'https://exemplo.com/episodio', 'link')
    await expect.poll(openedLinks).toEqual(['https://exemplo.com/episodio'])

    await press(window, 'Editar sessão 1')
    await expect(window.getByLabel('Título')).toHaveValue('Podcast sobre faróis')
    await window.getByLabel('Duração (minutos)').focus()
    await window.keyboard.press('Control+A')
    await window.keyboard.type('60')
    await window.keyboard.press('Enter')
    await expect(sessions.first()).toContainText('1 h · Compreensão 3 de 5')
    await expect(window.getByRole('region', { name: 'Esta semana' })).toContainText('1 h')

    await press(window, 'Excluir sessão 1')
    await expect(window.getByRole('button', { name: 'Cancelar' })).toBeFocused()
    await press(window, 'Excluir')
    await expect(window.getByText('Nenhuma sessão registrada ainda.')).toBeVisible()
    await expect(window.getByRole('button', { name: 'Registrar sessão de MAR' })).toBeFocused()
    expect(readdirSync(trash)).toHaveLength(1)

    // Um link em um card também abre.
    await press(window, '← Painel')
    await press(window, 'Revisar')
    await expect(window.getByRole('link')).toHaveCount(1)
    await press(window, 'climb', 'link')
    await expect.poll(openedLinks).toEqual(['https://exemplo.com/episodio', 'https://exemplo.com/climb'])
    await expect(window.getByRole('group', { name: 'Verso' })).toHaveCount(0)

    await window.keyboard.press('1')
    await press(window, '← Painel')
    // RN-42: um card pulado também foi revisado.
    await expect(entry).toContainText('Esta semana: 0 min e 1 card revisado')
  } finally {
    await close()
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
