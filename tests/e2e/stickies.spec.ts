import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { press, screenshot } from './window-actions.ts'

const TEXT = 'The old man climbed the stairs. The light was already on when he opened the door. '.repeat(8)

/** Uma história com um grifo no lugar e um sem lugar e sem nota. */
function createVault(root: string): string {
  const story = join(root, 'stories', 'the-lighthouse-keeper-ssssssssssss')
  const notes = join(story, 'notes')
  mkdirSync(notes, { recursive: true })
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ format: 1, id: 'vvvvvvvvvvvv', name: 'Inglês', review }))
  const created = 'created: 2026-12-01T10:00:00-03:00'
  const parts = [0, 1].map((index) => `<!-- part: paaaaaaaaaa${index} -->\n\n${TEXT}\n`)
  const fields = `id: ssssssssssss\ntitle: The Lighthouse Keeper\n${created}`
  writeFileSync(join(story, 'story.md'), `---\n${fields}\n---\n\n${parts.join('\n')}`)
  for (const [id, quote] of [
    ['haaaaaaaaaa1', 'old man'],
    ['haaaaaaaaaa2', 'vanished words'],
  ] as const) {
    const anchor = `quote: ${quote}\nbefore: "The "\nafter: " climbed the stairs."\nposition: 4\ncolor: yellow`
    writeFileSync(join(notes, `${id}.md`), `---\nid: ${id}\ntype: highlight\npart: paaaaaaaaaa0\n${anchor}\n${created}\n---\n`)
  }
  return notes
}

const column = (window: Page) => window.getByRole('region', { name: 'Notas', exact: true })
const stickies = (window: Page) => window.getByRole('list', { name: 'Post-its' }).getByRole('listitem')
const field = (window: Page) => window.getByRole('textbox', { name: 'Seu post-it, em Markdown' })
const leaving = (window: Page) => window.getByRole('dialog', { name: 'Sair sem salvar?' })
const button = (window: Page, name: string) => window.getByRole('button', { name, exact: true })

async function openStory(window: Page): Promise<void> {
  await press(window, 'Histórias')
  await window.getByRole('button', { name: /The Lighthouse Keeper/ }).press('Enter')
  await expect(window.getByRole('list', { name: 'Partes' })).toBeVisible()
}

async function expectNoOverflow(window: Page): Promise<void> {
  const overflow = 'document.documentElement.scrollWidth - document.documentElement.clientWidth'
  await expect.poll(() => window.evaluate(overflow)).toBe(0)
}

test('RF-19, RF-20, RN-32, RNF-06: writes, hides and removes notes beside the story', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-stickies-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  const notesFolder = createVault(vault)
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))
  const notes = () => readdirSync(notesFolder).map((file) => readFileSync(join(notesFolder, file), 'utf8'))
  const settings = () => JSON.parse(readFileSync(join(data, 'reading.json'), 'utf8')) as unknown

  let { app, close } = await launchApp(packaged, data)
  const resize = (width: number, height: number) =>
    app.evaluate(({ BrowserWindow }, [w, h]) => BrowserWindow.getAllWindows()[0]?.setSize(w!, h!), [width, height])
  try {
    let window = await app.firstWindow()
    await resize(1360, 900)
    await openStory(window)
    await expect(column(window)).toBeVisible()

    // RN-32: sem nota e sem o trecho, o grifo só pode ser removido.
    await expect(column(window)).toContainText('Sem lugar')
    await screenshot(window, 'stickies-lost-1360')
    await press(window, 'Remover o grifo “vanished words”')
    await expect(column(window)).not.toContainText('Sem lugar')
    await expect(window.getByRole('region', { name: 'Grifos' })).toBeFocused()
    expect(notes()).toHaveLength(1)

    // Um post-it vazio é recusado.
    await button(window, 'Novo post-it').press('Enter')
    await expect(field(window)).toBeFocused()
    await press(window, 'Salvar')
    await expect(column(window)).toContainText('Escreva algo no post-it.')
    await field(window).focus()
    await window.keyboard.type('**Vocabulário** do mar')
    await screenshot(window, 'stickies-edit-1360')

    // Esconder não perde o texto, e o botão avisa.
    await button(window, 'Esconder as notas').press('Enter')
    await expect(column(window)).toBeHidden()
    const pending = button(window, 'Mostrar as notas: há um texto não salvo')
    await expect(pending).toBeFocused()
    await screenshot(window, 'stickies-hidden-1360')
    await pending.press('Enter')
    await expect(field(window)).toHaveValue('**Vocabulário** do mar')

    // Um texto por vez: abrir um grifo pergunta antes de descartar.
    const highlight = window.getByRole('list', { name: 'Grifos' }).getByRole('button')
    await highlight.press('Enter')
    await expect(leaving(window)).toBeVisible()
    await window.keyboard.press('Enter')
    await expect(field(window)).toHaveValue('**Vocabulário** do mar')
    await field(window).focus()
    await press(window, 'Salvar')
    await expect(stickies(window).locator('strong')).toHaveText('Vocabulário')
    await expect(button(window, 'Novo post-it')).toBeFocused()

    await window.keyboard.press('Enter')
    await window.keyboard.type('Segundo')
    await press(window, 'Salvar')
    await expect(stickies(window)).toHaveCount(2)
    await expect(stickies(window).last()).toContainText('Segundo')
    await screenshot(window, 'stickies-list-1360')

    // Editar, e o Esc que cancela sem mudanças.
    await stickies(window).last().getByRole('button', { name: 'Editar post-it' }).press('Enter')
    await window.keyboard.press('Escape')
    const editButton = stickies(window).last().getByRole('button', { name: 'Editar post-it' })
    await expect(editButton).toBeFocused()
    await window.keyboard.press('Enter')
    await window.keyboard.press('Control+End')
    await window.keyboard.type(' post-it')
    await press(window, 'Salvar')
    await expect(stickies(window).last()).toContainText('Segundo post-it')
    await expect(editButton).toBeFocused()

    // A escolha da janela larga continua depois de fechar o app.
    await button(window, 'Esconder as notas').press('Enter')
    await expect.poll(settings).toEqual({ fontSize: 20, notesVisible: false })
    await close()
    ;({ app, close } = await launchApp(packaged, data))
    window = await app.firstWindow()
    await resize(1360, 900)
    await openStory(window)
    await expect(button(window, 'Mostrar as notas')).toBeVisible()
    await expect(column(window)).toBeHidden()
    await button(window, 'Mostrar as notas').press('Enter')
    await expect(stickies(window)).toHaveCount(2)
    await expect.poll(settings).toEqual({ fontSize: 20, notesVisible: true })

    // RNF-06: em janela estreita, começa recolhida, e abrir leva até ela sem mudar a escolha guardada.
    await resize(900, 760)
    await expect(column(window)).toBeHidden()
    await button(window, 'Mostrar as notas').press('Enter')
    await expect(column(window)).toBeFocused()
    await expect(column(window)).toBeInViewport()
    await expectNoOverflow(window)
    await screenshot(window, 'stickies-900')
    await resize(480, 800)
    await expectNoOverflow(window)
    await stickies(window).last().getByRole('button', { name: 'Editar post-it' }).press('Enter')
    await window.keyboard.type('x')
    await expectNoOverflow(window)
    await screenshot(window, 'stickies-edit-480')
    await button(window, 'Esconder as notas').press('Enter')
    await screenshot(window, 'stickies-hidden-480')
    await button(window, 'Mostrar as notas: há um texto não salvo').press('Enter')
    await field(window).press('Escape')
    await expect(leaving(window)).toBeVisible()
    await window.keyboard.press('Escape')
    await expect(field(window)).toBeVisible()
    await field(window).press('Control+a')
    await window.keyboard.type('Terceiro')
    await press(window, 'Salvar')
    await expect(stickies(window).last()).toContainText('Terceiro')
    expect(settings()).toEqual({ fontSize: 20, notesVisible: true })

    // Excluir sempre pede confirmação.
    await stickies(window).last().getByRole('button', { name: 'Excluir post-it' }).press('Enter')
    const confirmation = window.getByRole('dialog', { name: 'Excluir este post-it?' })
    await expect(confirmation).toBeVisible()
    await screenshot(window, 'stickies-delete-480')
    await window.keyboard.press('Enter')
    await expect(confirmation).toHaveCount(0)
    await expect(stickies(window)).toHaveCount(2)
    await stickies(window).last().getByRole('button', { name: 'Excluir post-it' }).press('Enter')
    await press(window, 'Excluir')
    await expect(stickies(window)).toHaveCount(1)
    await expect(window.getByRole('region', { name: 'Post-its' })).toBeFocused()
    expect(notes()).toHaveLength(2)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
