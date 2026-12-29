import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { press, screenshot } from './window-actions.ts'

const FIRST = 'The old man **climbed** the stairs. The light was already on when he opened the door.'
const SECOND = 'Nobody had told them about the storm. It came from the north, during the night, over the sea.'
const FILLER = 'Every evening, Nora lit the lamp before the first boats came home. '.repeat(6)

function createVault(root: string): string {
  const story = join(root, 'stories', 'the-lighthouse-keeper-ssssssssssss')
  mkdirSync(story, { recursive: true })
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ format: 1, id: 'vvvvvvvvvvvv', name: 'Inglês', review }))
  const parts = [`${FIRST}\n\n${FILLER}`, SECOND, FILLER].map(
    (text, index) => `<!-- part: paaaaaaaaaa${index} -->\n\n${text}\n`,
  )
  const fields = 'id: ssssssssssss\ntitle: The Lighthouse Keeper\ncreated: 2026-12-01T10:00:00-03:00'
  writeFileSync(join(story, 'story.md'), `---\n${fields}\n---\n\n${parts.join('\n')}`)
  return join(story, 'notes')
}

/** Onde o trecho está na janela, depois de rolar até ele. */
async function placeOf(window: Page, quote: string): Promise<{ x: number; y: number; right: number }> {
  return window.evaluate(`(() => {
    const quote = ${JSON.stringify(quote)}
    const walker = document.createTreeWalker(document.querySelector('ol[aria-label=Partes]'), NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const start = walker.currentNode.data.indexOf(quote)
      if (start === -1) continue
      const range = document.createRange()
      range.setStart(walker.currentNode, start)
      range.setEnd(walker.currentNode, start + quote.length)
      const visible = range.getBoundingClientRect()
      if (visible.top < 100 || visible.bottom > innerHeight - 150) scrollBy(0, visible.top - innerHeight / 2)
      const { left, right, top, height } = range.getBoundingClientRect()
      return { x: left, y: top + height / 2, right }
    }
    throw new Error('Trecho ausente: ' + quote)
  })()`)
}

async function drag(window: Page, from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
  await window.mouse.move(from.x, from.y)
  await window.mouse.down()
  await window.mouse.move(to.x, to.y, { steps: 5 })
  await window.mouse.up()
}

async function select(window: Page, quote: string): Promise<void> {
  const { x, y, right } = await placeOf(window, quote)
  await drag(window, { x: x + 1, y }, { x: right - 1, y })
}

async function clickText(window: Page, quote: string): Promise<void> {
  const { x, y, right } = await placeOf(window, quote)
  await window.mouse.click((x + right) / 2, y)
}

const bar = (window: Page) => window.getByRole('group', { name: 'Texto selecionado' })
const popup = (window: Page) => window.getByRole('dialog', { name: /^(Grifo: |Novo grifo)/ })
const highlights = (window: Page) => window.getByRole('list', { name: 'Grifos' }).getByRole('button')
const painted = (window: Page, name: string) =>
  window.evaluate(`[...(CSS.highlights.get('${name}') ?? [])].map(String).join('|')`)

/** A foto só depois da animação de entrada. */
async function settled(window: Page, name: string): Promise<void> {
  await window.evaluate(`Promise.all(
    [...document.querySelectorAll('[popover], dialog')].flatMap((box) => box.getAnimations()).map(({ finished }) => finished),
  ).then(() => undefined)`)
  await screenshot(window, name)
}

async function openStory(window: Page): Promise<void> {
  await press(window, 'Histórias')
  await window.getByRole('button', { name: /The Lighthouse Keeper/ }).press('Enter')
  await expect(window.getByRole('list', { name: 'Partes' })).toBeVisible()
}

async function expectInsideWindow(window: Page): Promise<void> {
  await expect(popup(window)).toBeVisible()
  const inside = `(() => {
    const { left, top, right, bottom } = document.querySelector('[role=dialog]').getBoundingClientRect()
    return left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight
  })()`
  await expect.poll(() => window.evaluate(inside)).toBe(true)
}

test('RF-16 to RF-18, RN-30, RN-31, RN-33: highlights, annotates and removes', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-highlights-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  const notesFolder = createVault(vault)
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))
  const notes = () => readdirSync(notesFolder).map((file) => readFileSync(join(notesFolder, file), 'utf8'))

  let { app, close } = await launchApp(packaged, data)
  const resize = async (width: number, height: number) => {
    await app.evaluate(({ BrowserWindow }, [w, h]) => BrowserWindow.getAllWindows()[0]?.setSize(w!, h!), [width, height])
  }
  try {
    let window = await app.firstWindow()
    await resize(1360, 900)
    await openStory(window)

    // Só grifar.
    await select(window, 'already on')
    await expect(bar(window)).toBeVisible()
    await settled(window, 'highlights-bar-1360')
    await bar(window).getByRole('button', { name: 'Grifar', exact: true }).click()
    await expect(bar(window)).toHaveCount(0)
    await expect(highlights(window)).toHaveCount(1)
    await expect.poll(() => painted(window, 'note')).toBe('already on')

    // Cancelar não deixa um grifo. O texto não salvo pede confirmação, e clicar fora não o perde.
    await select(window, 'the stairs')
    await bar(window).getByRole('button', { name: 'Grifar e anotar' }).click()
    await expect(popup(window).getByRole('textbox')).toBeFocused()
    await expect.poll(() => painted(window, 'note-open')).toBe('the stairs')
    await window.keyboard.type('**climb** não precisa de "up" aqui.')
    // A cor do popup não pode passar para o campo, que é claro.
    await expect(popup(window).getByRole('textbox')).toHaveCSS('color', 'rgb(46, 15, 102)')
    await window.mouse.click(700, 20)
    await expect(popup(window)).toBeVisible()
    await settled(window, 'highlights-edit-1360')
    await window.keyboard.press('Escape')
    await expect(window.getByRole('dialog', { name: 'Sair sem salvar?' })).toBeVisible()
    await window.keyboard.press('Enter')
    await expect(popup(window).getByRole('textbox')).toHaveValue('**climb** não precisa de "up" aqui.')
    expect(notes()).toHaveLength(1)
    await popup(window).getByRole('button', { name: 'Salvar' }).click()
    await expect(popup(window)).toHaveCount(0)
    await expect(highlights(window)).toHaveCount(2)

    await select(window, 'the storm')
    await bar(window).getByRole('button', { name: 'Grifar e anotar' }).click()
    await window.keyboard.press('Escape')
    await expect(popup(window)).toHaveCount(0)
    expect(notes()).toHaveLength(2)

    // Uma seleção entre duas partes não oferece nada.
    const [start, end] = [await placeOf(window, 'opened the door'), await placeOf(window, 'Nobody')]
    expect(end.y).toBeGreaterThan(start.y)
    await drag(window, start, { x: end.right, y: end.y })
    expect(await window.evaluate('String(getSelection())')).toContain('Nobody')
    await expect(bar(window)).toHaveCount(0)
    await window.mouse.click(700, 20)

    // Três cliques no último parágrafo de uma parte levam a seleção até a parte seguinte.
    const last = await placeOf(window, 'from the north')
    await window.mouse.click(last.x + 5, last.y, { clickCount: 3 })
    await expect(bar(window)).toBeVisible()
    await window.mouse.click(700, 20)
    await expect(bar(window)).toHaveCount(0)

    // RN-31: selecionar sobre um grifo abre o que já existe. Clicar nele também.
    await select(window, 'was already')
    await expect(popup(window)).toContainText('Este grifo não tem nota.')
    await window.keyboard.press('Escape')
    await clickText(window, 'the stairs')
    await expect(popup(window).locator('strong')).toHaveText('climb')
    await settled(window, 'highlights-popup-1360')
    await window.mouse.click(700, 20)
    await expect(popup(window)).toHaveCount(0)
    await close()

    // Os grifos reaparecem ao reabrir a história, e são alcançáveis só pelo teclado.
    ;({ app, close } = await launchApp(packaged, data))
    window = await app.firstWindow()
    await resize(900, 760)
    await openStory(window)
    await expect.poll(() => painted(window, 'note')).toBe('the stairs|already on')
    // RNF-06: em janela estreita, a coluna de notas começa recolhida.
    await expect(highlights(window)).toHaveCount(0)
    await press(window, 'Mostrar as notas')
    await highlights(window).first().focus()
    await window.keyboard.press('Enter')
    await expectInsideWindow(window)
    await expect.poll(() => painted(window, 'note-open')).toBe('the stairs')
    await settled(window, 'highlights-popup-900')
    await press(window, 'Editar nota')
    await window.keyboard.press('Control+End')
    await window.keyboard.type(' Nunca.')
    await press(window, 'Salvar')
    await expect(popup(window)).toHaveCount(0)
    await expect(highlights(window).first()).toBeFocused()
    expect(notes().join()).toContain('aqui. Nunca.')

    // RN-33: com nota, remover pede confirmação. Sem nota, não.
    await window.keyboard.press('Enter')
    await press(window, 'Remover grifo')
    const confirmation = window.getByRole('dialog', { name: 'Remover este grifo?' })
    await expect(confirmation).toBeVisible()
    await settled(window, 'highlights-remove')
    await window.keyboard.press('Enter')
    await expect(confirmation).toHaveCount(0)
    await expect(popup(window)).toBeVisible()
    await press(window, 'Remover grifo')
    await press(window, 'Excluir')
    await expect(highlights(window)).toHaveCount(1)
    await expect(window.getByRole('region', { name: 'Grifos' })).toBeFocused()

    // Com a maior fonte e sem movimento.
    await window.emulateMedia({ reducedMotion: 'reduce' })
    const larger = window.getByRole('button', { name: 'Aumentar a fonte' })
    while (await larger.isEnabled()) {
      const size = await window.evaluate("getComputedStyle(document.querySelector('[data-part-text]')).fontSize")
      await larger.click()
      await expect(window.locator('[data-part-text]').first()).not.toHaveCSS('font-size', String(size))
    }
    await resize(480, 800)
    await expect
      .poll(() => window.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
      .toBe(0)
    await select(window, 'over the sea')
    await expect(bar(window)).toBeVisible()
    await settled(window, 'highlights-bar-480')
    await bar(window).getByRole('button', { name: 'Grifar e anotar' }).click()
    await expectInsideWindow(window)
    await settled(window, 'highlights-edit-480')
    await window.keyboard.type('Sobre o mar.')
    await popup(window).getByRole('button', { name: 'Salvar' }).click()
    await expect(highlights(window)).toHaveCount(2)
    await highlights(window).last().scrollIntoViewIfNeeded()
    await settled(window, 'highlights-list-480')
    await highlights(window).first().focus()
    await window.keyboard.press('Enter')
    await expectInsideWindow(window)
    await press(window, 'Remover grifo')
    await expect(highlights(window)).toHaveCount(1)
    expect(notes()).toHaveLength(1)

    // O trecho apagado por fora continua na lista, com a nota, e nada é gravado.
    const before = notes()
    const storyFile = join(notesFolder, '..', 'story.md')
    writeFileSync(storyFile, readFileSync(storyFile, 'utf8').replace(', over the sea', ''))
    await app.evaluate(({ app, BrowserWindow }) => app.emit('browser-window-focus', {}, BrowserWindow.getAllWindows()[0]))
    await expect(highlights(window).first()).toContainText('Trecho não encontrado · Com nota')
    await expect.poll(() => painted(window, 'note')).toBe('')
    await highlights(window).first().focus()
    await window.keyboard.press('Enter')
    await expectInsideWindow(window)
    await expect(popup(window)).toContainText('over the sea')
    await expect(popup(window)).toContainText('Sobre o mar.')
    await settled(window, 'highlights-lost-480')
    expect(notes()).toEqual(before)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
