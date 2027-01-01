import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { press, takePhotos } from './window-actions.ts'

const id = (name: string) => name.padEnd(12, '0')
const CREATED = '2026-12-01T10:00:00-03:00'

/** O texto pintado pela busca, que não é um elemento da página. */
const painted = (window: Page) =>
  window.evaluate(`[...(CSS.highlights.get('found') ?? [])].map((range) => range.toString()).join('|')`)
/** Se o primeiro trecho pintado está dentro da janela. */
const isVisible = (window: Page) =>
  window.evaluate(`(() => {
    const [range] = CSS.highlights.get('found') ?? []
    const area = range?.getBoundingClientRect()
    return area !== undefined && area.top >= 0 && area.bottom <= innerHeight
  })()`)

test('RN-61, RN-63: finds a word anywhere with Ctrl+F and opens it in its place', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-search-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  for (const path of [data, vault]) mkdirSync(path)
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

    const write = (path: string, text: string) => {
      mkdirSync(join(vault, path, '..'), { recursive: true })
      writeFileSync(join(vault, path), text)
    }
    const filler = 'The light was already on when she opened the door.\n\n'.repeat(12)
    write(
      `stories/${id('keeper')}/story.md`,
      `---\nid: ${id('keeper')}\ntitle: The Keeper\ncreated: ${CREATED}\n---\n\n<!-- part: ${id('one')} -->\n\n${filler}\n<!-- part: ${id('two')} -->\n\n${filler}He **climbed** the lighthouse.\n`,
    )
    write(
      `stories/${id('keeper')}/notes/${id('sticky')}.md`,
      `---\nid: ${id('sticky')}\ntype: sticky\ncreated: ${CREATED}\n---\n\nA lighthouse is a *farol*\n`,
    )
    write(
      `stories/${id('keeper')}/notes/${id('mark')}.md`,
      `---\nid: ${id('mark')}\ntype: highlight\npart: ${id('two')}\nquote: climbed\nbefore: "He "\nafter: " the lighthouse."\nposition: ${filler.replace(/\s+/g, ' ').length + 3}\ncolor: yellow\ncreated: ${CREATED}\n---\n\nsubiu\n`,
    )
    write(`decks/${id('verbs')}/deck.md`, `---\nid: ${id('verbs')}\nname: Verbs\ncreated: ${CREATED}\nstories: []\n---\n`)
    for (let number = 1; number <= 130; number++)
      write(
        `decks/${id('verbs')}/cards/${id(`card${number}x`)}.md`,
        `---\nid: ${id(`card${number}x`)}\ncreated: ${new Date(Date.UTC(2026, 11, 1, 0, number)).toISOString()}\n---\n\n${number === 125 ? 'farol' : `word ${number}`}\n\n<!-- back -->\n\nverso ${number}\n`,
      )
    await app.evaluate(({ app, BrowserWindow }) => {
      app.emit('browser-window-focus', {}, BrowserWindow.getAllWindows()[0])
    })
    await expect(window.getByText('The Keeper').first()).toBeVisible()

    const dialog = window.getByRole('dialog', { name: 'Buscar no vault' })
    const field = dialog.getByRole('combobox', { name: 'Palavra ou frase' })
    const options = dialog.getByRole('option')

    // Um post-it: a coluna de notas aparece.
    await window.keyboard.press('Control+f')
    await expect(field).toBeFocused()
    await expect(dialog).toContainText('Procure em histórias, traduções, cards, decks e notas.')
    await window.keyboard.type('xyz')
    await expect(dialog).toContainText('Nada encontrado com “xyz”.')
    await field.fill('farol')
    await expect(options).toHaveCount(2)
    await expect(options.first()).toHaveAttribute('aria-selected', 'true')
    await takePhotos(app, window, 'search')
    await window.keyboard.press('ArrowDown')
    await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true')
    await window.keyboard.press('Enter')
    await expect(dialog).toHaveCount(0)
    await expect.poll(() => painted(window)).toBe('farol')
    await expect(window.getByRole('heading', { name: 'The Keeper' })).toBeVisible()
    expect(await isVisible(window)).toBe(true)
    // Some sozinho, e nada foi gravado.
    await expect.poll(() => painted(window), { timeout: 6000 }).toBe('')

    // Com a história aberta, a parte dela vem primeiro. A palavra está longe do topo.
    await window.keyboard.press('Control+f')
    await field.fill('LIGHTHOUSE')
    await expect(dialog.getByRole('group').first()).toHaveAccessibleName(/^Nesta história/)
    await expect(options.first()).toContainText('Parte 2')
    await takePhotos(app, window, 'search-story')
    await window.keyboard.press('Enter')
    await expect.poll(() => painted(window)).toBe('lighthouse')
    expect(await isVisible(window)).toBe(true)
    await takePhotos(app, window, 'search-found')

    // A nota de um grifo abre no popup, ao lado do trecho. Um Enter antes da resposta espera por ela.
    for (let time = 0; time < 5; time++) {
      await window.keyboard.press('Control+f')
      await field.fill('subiu')
      await window.keyboard.press('Enter')
      await expect(window.getByRole('dialog', { name: 'Grifo: climbed' })).toContainText('subiu')
      if (time === 0) await takePhotos(app, window, 'search-note')
      await window.keyboard.press('Escape')
      await expect(window.getByRole('dialog')).toHaveCount(0)
    }

    // Um card além dos 100 primeiros do deck.
    await window.keyboard.press('Control+f')
    await field.fill('farol')
    await options.filter({ hasText: 'Verbs' }).click()
    await expect.poll(() => painted(window)).toBe('farol')
    expect(await isVisible(window)).toBe(true)
    await expect(window.locator(`[data-card="${id('card125x')}"]`)).toBeFocused()

    // Um deck, a partir de um campo de texto.
    await window.getByRole('searchbox', { name: 'Procurar card' }).focus()
    await window.keyboard.press('Control+f')
    await field.fill('verb')
    await window.keyboard.press('Enter')
    await expect.poll(() => painted(window)).toBe('Verb')

    // No meio da revisão, fechar volta ao mesmo card.
    await window.getByRole('navigation').getByRole('button', { name: 'Início' }).click()
    await press(window, 'Revisar agora')
    await expect(window.getByRole('button', { name: 'Mostrar verso' })).toBeVisible()
    await window.keyboard.press('Space')
    await expect(window.getByRole('button', { name: /Moderado/ })).toBeVisible()
    const shown = await window.getByRole('main').innerText()
    await window.keyboard.press('Control+f')
    // As teclas da revisão são texto aqui.
    await window.keyboard.type('3 word')
    await expect(options.first()).toBeVisible()
    await window.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    expect(await window.getByRole('main').innerText()).toBe(shown)
    await window.keyboard.press('3')
    await expect(window.getByRole('button', { name: 'Mostrar verso' })).toBeVisible()
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
