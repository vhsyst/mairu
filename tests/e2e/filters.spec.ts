import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { press, takePhotos } from './window-actions.ts'

const id = (name: string) => name.padEnd(12, '0')
const CREATED = '2026-12-01T10:00:00-03:00'

test('RF-05, RN-63: filters stories, decks and cards, and keeps the filter after opening an item', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-filters-'))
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
    for (const [key, title] of [['one', 'Lição 1'], ['two', 'Lição 2'], ['train', 'Night Train']] as const)
      write(
        `stories/${id(key)}/story.md`,
        `---\nid: ${id(key)}\ntitle: ${title}\ncreated: ${CREATED}\n---\n\n<!-- part: ${id(`part${key}`)} -->\n\nText.\n`,
      )
    for (const [key, name, stories] of [
      ['verbs', 'Verbs', `[${id('train')}]`],
      ['nouns', 'Nouns', `[${id('train')}, ${id('one')}]`],
      ['unit', 'Lição', '[]'],
    ] as const)
      write(`decks/${id(key)}/deck.md`, `---\nid: ${id(key)}\nname: ${name}\ncreated: ${CREATED}\nstories: ${stories}\n---\n`)
    for (const [index, [front, back]] of [['climb', 'subir'], ['lesson', 'lição'], ['fall', 'cair']].entries())
      write(
        `decks/${id('verbs')}/cards/${id(front!)}.md`,
        `---\nid: ${id(front!)}\ncreated: 2026-12-01T10:0${index}:00-03:00\n---\n\n${front}\n\n<!-- back -->\n\n${back}\n`,
      )
    await app.evaluate(({ app, BrowserWindow }) => {
      app.emit('browser-window-focus', {}, BrowserWindow.getAllWindows()[0])
    })
    await expect(window.getByRole('button', { name: /Night Train/ }).first()).toBeVisible()

    const nav = window.getByRole('navigation')
    const items = window.locator('main section li')
    const filters = window.getByRole('search')
    const result = filters.getByRole('status')
    const clear = filters.getByRole('button', { name: 'Limpar filtros' })

    // Histórias: título e estado, juntos.
    await nav.getByRole('button', { name: 'Histórias' }).click()
    const story = window.getByRole('searchbox', { name: 'Procurar história' })
    const status = window.getByRole('combobox', { name: 'Estado' })
    await expect(items).toHaveCount(3)
    await expect(result).toHaveText('3 histórias')
    await expect(clear).toHaveCount(0)
    await story.fill('LICAO')
    await expect(items).toHaveCount(2)
    await expect(result).toHaveText('2 de 3 histórias')
    await takePhotos(app, window, 'filter-stories')
    await status.selectOption('Concluídas')
    await expect(items).toHaveCount(0)
    await expect(result).toHaveText('Nada encontrado com “LICAO”.')
    await takePhotos(app, window, 'filter-nothing')
    await status.selectOption('Não iniciadas')

    // Abrir e voltar mantém o filtro, também passando por outra tela.
    await items.first().getByRole('button').click()
    await press(window, 'Voltar para as histórias')
    await expect(story).toHaveValue('LICAO')
    await expect(status).toHaveValue('new')
    await expect(items).toHaveCount(2)
    await nav.getByRole('button', { name: 'Início' }).click()
    await nav.getByRole('button', { name: 'Histórias' }).click()
    await expect(items).toHaveCount(2)

    await press(window, 'Limpar filtros')
    await expect(items).toHaveCount(3)
    await expect(story).toBeFocused()
    await expect(status).toHaveValue('all')

    // Decks: só as histórias que têm deck entram na escolha.
    await nav.getByRole('button', { name: 'Decks' }).click()
    const linked = window.getByRole('combobox', { name: 'História ligada' })
    await expect(linked.getByRole('option')).toHaveText(['Todos os decks', 'Lição 1', 'Night Train'])
    await linked.selectOption('Night Train')
    await expect(result).toHaveText('2 de 3 decks')
    await window.getByRole('searchbox', { name: 'Procurar deck' }).fill('verb')
    await expect(items).toHaveCount(1)
    await takePhotos(app, window, 'filter-decks')
    await items.getByRole('button').click()

    // Dentro do deck: frente e verso, com a posição que o card tem no deck.
    const card = window.getByRole('searchbox', { name: 'Procurar card' })
    const cards = window.getByRole('list', { name: 'Cards' }).getByRole('listitem')
    await expect(cards).toHaveCount(3)
    // Em um campo de texto, `r` e `e` são letras, e não atalhos (RN-61).
    await card.pressSequentially('LICAO')
    await expect(cards).toHaveCount(1)
    await expect(cards).toContainText('lesson')
    await expect(window.getByRole('button', { name: 'Editar card 2' })).toBeVisible()
    await takePhotos(app, window, 'filter-cards')

    // Um card novo não fica escondido pelo filtro.
    await press(window, 'Novo card')
    await window.getByRole('textbox', { name: 'Frente' }).fill('run')
    await press(window, 'Criar card')
    await expect(window.getByRole('dialog')).toContainText('1 card criado')
    await window.keyboard.press('Escape')
    await expect(card).toHaveValue('')
    await expect(cards).toHaveCount(4)

    await press(window, 'Voltar para os decks')
    await expect(linked).toHaveValue(id('train'))
    await expect(items).toHaveCount(1)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
