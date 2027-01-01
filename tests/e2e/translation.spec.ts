import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { choose, press, takePhotos } from './window-actions.ts'

const id = (name: string) => name.padEnd(12, '0')
const CREATED = '2026-12-01T10:00:00-03:00'
const FOLDER = join('stories', id('keeper'))

function createVault(root: string): void {
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  const write = (path: string, text: string) => {
    mkdirSync(join(root, path, '..'), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  write('mairu.json', JSON.stringify({ format: 1, id: id('vault'), name: 'Inglês', review }))
  const texts = ['The old man climbed the stairs.', 'The light was already on.', 'The storm came from the north.']
  write(
    join(FOLDER, 'story.md'),
    `---\nid: ${id('keeper')}\ntitle: The Keeper\ncreated: ${CREATED}\n---\n${texts.map((text, index) => `\n<!-- part: ${id(`part${index}x`)} -->\n\n${text}\n`).join('')}`,
  )
  write(
    join(FOLDER, 'notes', `${id('mark')}.md`),
    `---\nid: ${id('mark')}\ntype: highlight\npart: ${id('part1x')}\nquote: already on\nbefore: "The light was "\nafter: "."\nposition: 14\ncolor: yellow\ncreated: ${CREATED}\n---\n`,
  )
}

const painted = (window: Page) =>
  window.evaluate(`[...(CSS.highlights.get('found') ?? [])].map((range) => range.toString()).join('|')`)

test('RN-64 to RN-67: translates parts, hides them by default and finds them in the search', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-translation-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  createVault(vault)
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))
  const file = join(vault, FOLDER, 'translation.md')
  const original = readFileSync(join(vault, FOLDER, 'story.md'), 'utf8')

  const { app, close } = await launchApp(testInfo.project.name === 'packaged', data)
  try {
    const window = await app.firstWindow()
    const translationOf = (position: number) =>
      window.getByRole('group', { name: `Tradução da parte ${position}`, exact: true })
    const translations = window.getByRole('group', { name: /^Tradução da parte/ })
    const button = (name: string | RegExp) => window.getByRole('button', { name, exact: true })
    const openStory = async () => {
      await press(window, 'Histórias')
      await window.getByRole('main').getByRole('button', { name: /The Keeper|Ler|Continuar/ }).first().click()
      await expect(window.getByRole('heading', { name: 'The Keeper' })).toBeVisible()
    }
    await openStory()
    // RN-64: sem nenhuma tradução, nenhum botão.
    await expect(button(/tradução|traduções/i)).toHaveCount(0)

    // Só a segunda parte.
    await window.keyboard.press('e')
    await press(window, 'Adicionar tradução à parte 2 (opcional)')
    await expect(window.getByLabel('Tradução da parte 2 (opcional)')).toBeFocused()
    await window.keyboard.type('A luz **já** estava acesa.')
    await takePhotos(app, window, 'translation-editor')
    await window.keyboard.press('Control+Enter')
    await expect(button('Mostrar tradução da parte 2')).toBeVisible()
    await expect(button('Mostrar todas as traduções')).toBeVisible()
    await expect(button(/^Mostrar tradução da parte/)).toHaveCount(1)
    expect(existsSync(file)).toBe(true)
    expect(readFileSync(join(vault, FOLDER, 'story.md'), 'utf8')).toBe(original)

    // RN-65: abre escondida. RN-66: o grifo continua no original.
    await expect(translations).toHaveCount(0)
    await press(window, 'Mostrar tradução da parte 2')
    await expect(translationOf(2)).toHaveText('A luz já estava acesa.')
    await expect(window.locator('[data-part-text="1"]')).toHaveText('The light was already on.')
    await expect(button('Esconder tradução da parte 2')).toBeFocused()
    await window.keyboard.press('Enter')
    await expect(translations).toHaveCount(0)

    // Colar tudo: a prévia mostra o que falta, o que sobra e o que será trocado.
    await window.keyboard.press('e')
    await press(window, 'Colar a tradução')
    const dialog = window.getByRole('dialog')
    await dialog.getByLabel('Tradução inteira').fill('Um.\n\nDois.\n\nTrês.\n\nQuatro.')
    await expect(dialog).toContainText('Há 4 traduções para 3 partes.')
    await expect(dialog).toContainText('Sem parte')
    await expect(dialog.getByRole('button', { name: 'Aplicar às partes' })).toBeDisabled()
    await dialog.getByLabel('Tradução inteira').fill('O velho subiu as escadas.\n\nA luz já estava ligada.')
    await expect(dialog).toContainText('2 de 3 partes com tradução neste texto. 1 tradução que já existe será trocada.')
    await expect(dialog).toContainText('Sem tradução aqui')
    await takePhotos(app, window, 'translation-paste')
    await press(window, 'Aplicar às partes')
    await expect(window.getByLabel('Tradução da parte 2 (opcional)')).toHaveValue('A luz já estava ligada.')
    await window.keyboard.press('Control+Enter')

    // `T`: sem parte atual, vale para todas.
    await expect(button('Mostrar todas as traduções')).toBeVisible()
    await window.keyboard.press('t')
    await expect(translations).toHaveCount(2)
    await takePhotos(app, window, 'translation-reading')
    await window.keyboard.press('t')
    await expect(translations).toHaveCount(0)
    await press(window, 'Começar')
    await expect(window.getByText('Você está aqui')).toBeVisible()
    await window.keyboard.press('t')
    await expect(translations).toHaveCount(1)
    await expect(translationOf(1)).toHaveText('O velho subiu as escadas.')

    // A busca abre a tradução achada.
    await window.keyboard.press('Control+f')
    await window.keyboard.type('ligada')
    await expect(window.getByRole('option')).toHaveCount(1)
    await window.keyboard.press('Enter')
    await expect.poll(() => painted(window)).toBe('ligada')
    await expect(translations).toHaveCount(1)
    await expect(translationOf(2)).toBeVisible()

    // RN-67: excluir a parte avisa e leva a tradução.
    await window.keyboard.press('e')
    await press(window, 'Excluir parte 1')
    await expect(window.getByRole('dialog')).toContainText('A tradução dela também sai.')
    await press(window, 'Excluir')
    await window.keyboard.press('Control+Enter')
    await expect(button('Mais ações da história')).toBeVisible()
    await expect(window.getByText('The old man climbed the stairs.')).toHaveCount(0)
    expect(readFileSync(file, 'utf8')).not.toContain('O velho')
    expect(readFileSync(file, 'utf8')).toContain('A luz já estava ligada.')
    expect(readdirSync(join(vault, FOLDER, 'notes'))).toHaveLength(1)
    await choose(window, 'Mais ações da história', 'Editar história')
    await expect(button('Editar tradução da parte 1')).toBeVisible()
  } finally {
    await close()
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
