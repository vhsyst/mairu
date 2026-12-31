import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { select } from './select-text.ts'
import { choose, press, screenshot, settled } from './window-actions.ts'

const FIRST = 'The old man **climbed** the stairs. The light was already on when he opened the door.'
const SECOND = 'Nobody had told them about the storm. It came from the north, during the night.'

function createVault(root: string): string {
  const story = join(root, 'stories', 'the-lighthouse-keeper-ssssssssssss')
  mkdirSync(story, { recursive: true })
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ format: 1, id: 'vvvvvvvvvvvv', name: 'Inglês', review }))
  const parts = [FIRST, SECOND].map((text, index) => `<!-- part: paaaaaaaaaa${index} -->\n\n${text}\n`)
  const fields = 'id: ssssssssssss\ntitle: The Lighthouse Keeper\ncreated: 2026-12-01T10:00:00-03:00'
  writeFileSync(join(story, 'story.md'), `---\n${fields}\n---\n\n${parts.join('\n')}`)
  return join(story, 'notes')
}

const highlights = (window: Page) => window.getByRole('list', { name: 'Grifos' }).getByRole('listitem')
const stickies = (window: Page) => window.getByRole('list', { name: 'Post-its' }).getByRole('listitem')
const painted = (window: Page) =>
  window.evaluate("[...(CSS.highlights.get('note') ?? [])].map(String).join('|')")

async function highlight(window: Page, quote: string, note = ''): Promise<void> {
  const count = await highlights(window).count()
  await select(window, quote)
  const bar = window.getByRole('group', { name: 'Texto selecionado' })
  await bar.getByRole('button', { name: note ? 'Grifar e anotar' : 'Grifar', exact: true }).click()
  if (note) {
    await window.keyboard.type(note)
    await window.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click()
  }
  await expect(highlights(window)).toHaveCount(count + 1)
}

test('RN-32: editing a story never loses a note', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-edited-notes-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  const notesFolder = createVault(vault)
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))
  const notes = () => readdirSync(notesFolder).map((file) => readFileSync(join(notesFolder, file), 'utf8'))

  const { app, close } = await launchApp(testInfo.project.name === 'packaged', data)
  const resize = (width: number, height: number) =>
    app.evaluate(({ BrowserWindow }, [w, h]) => BrowserWindow.getAllWindows()[0]?.setSize(w!, h!), [width, height])
  try {
    const window = await app.firstWindow()
    await resize(1360, 900)
    await press(window, 'Histórias')
    await window.getByRole('button', { name: /The Lighthouse Keeper/ }).press('Enter')
    await highlight(window, 'the stairs', 'Fica no lugar.')
    await highlight(window, 'already on', 'Perde o trecho.')
    await highlight(window, 'told them', 'Perde a parte.')
    await highlight(window, 'the north')
    const text = (position: number) => window.getByRole('textbox', { name: `Texto da parte ${position}` })
    const saved = () => expect(window.getByRole('list', { name: 'Grifos' })).toBeVisible()

    // O trecho segue o texto, também com o Markdown em volta alterado. O que sumiu vira post-it.
    await choose(window, 'Mais ações da história', 'Editar história')
    await text(1).fill('At night, the old man climbed **the** stairs. The light was off.')
    await window.keyboard.press('Control+Enter')
    await saved()
    await expect(stickies(window)).toHaveCount(1)
    await expect(stickies(window).locator('blockquote')).toHaveText('already on')
    await expect(stickies(window)).toContainText('Perde o trecho.')
    await expect(highlights(window)).toHaveCount(3)
    await expect.poll(() => painted(window)).toContain('the| stairs')
    await screenshot(window, 'edited-notes-sticky-1360')

    // Mesmo já sem texto, uma parte com notas não sai sem avisar.
    await choose(window, 'Mais ações da história', 'Editar história')
    await text(2).fill('')
    await press(window, 'Excluir parte 2')
    const dialog = window.getByRole('dialog', { name: 'Excluir a parte 2?' })
    await expect(dialog).toContainText('1 nota dela vira um post-it da história, com o trecho citado.')
    await expect(dialog).toContainText('1 grifo sem nota fica sem lugar.')
    await settled(window, 'edited-notes-delete-1360')
    await resize(480, 800)
    await settled(window, 'edited-notes-delete-480')
    await resize(1360, 900)
    await dialog.getByRole('button', { name: 'Excluir' }).click()
    await expect(dialog).toHaveCount(0)
    await press(window, 'Salvar')
    await saved()
    await expect(stickies(window)).toHaveCount(2)
    await expect(stickies(window).last()).toContainText('Perde a parte.')
    await expect(highlights(window)).toHaveCount(2)
    await expect(highlights(window).last()).toContainText('Sem lugar')
    await screenshot(window, 'edited-notes-part-1360')
    expect(notes()).toHaveLength(4)
    expect(notes().filter((note) => note.includes('type: sticky'))).toHaveLength(2)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
