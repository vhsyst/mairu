import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { choose, press, screenshot } from './window-actions.ts'

const CREATED = 'created: 2026-12-01T10:00:00-03:00'
const KEEPER = 'saaaaaaaaaaa'
const LAST = 'szzzzzzzzzzz'

function createVault(root: string): void {
  mkdirSync(root)
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ format: 1, id: 'vvvvvvvvvvvv', name: 'Inglês', review }))

  const addStory = (id: string, title: string) => {
    mkdirSync(join(root, 'stories', `story-${id}`), { recursive: true })
    const parts = ['one', 'two', 'three'].map((text, index) => `<!-- part: ${id.slice(0, 11)}${index} -->\n\nPart ${text}.\n`)
    writeFileSync(join(root, 'stories', `story-${id}`, 'story.md'), `---\nid: ${id}\ntitle: ${title}\n${CREATED}\n---\n\n${parts.join('\n')}`)
  }
  addStory(KEEPER, 'The Lighthouse Keeper')
  for (const index of [1, 2, 3, 4, 5, 6]) addStory(`sbbbbbbbbbb${index}`, `Night Train ${index}`)
  addStory(LAST, 'A Very Long Title About a Borrowed Umbrella and Everyone Who Carried It Home')

  const deck = join(root, 'decks', 'verbs-dddddddddddd')
  mkdirSync(join(deck, 'cards'), { recursive: true })
  writeFileSync(join(deck, 'deck.md'), `---\nid: dddddddddddd\nname: Verbs\nstories: []\n${CREATED}\n---\n`)
  for (const [index, front] of ['climb', 'light', 'carry'].entries())
    writeFileSync(
      join(deck, 'cards', `caaaaaaaaaa${index}.md`),
      `---\nid: caaaaaaaaaa${index}\ncreated: 2026-12-01T10:00:0${index}-03:00\n---\n\n${front}\n\n<!-- back -->\n\nverso ${index}\n`,
    )
}

test('RF-03, RF-04, RF-23, RF-26, RN-12: links a deck, continues the story and browses the cards', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-linked-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  createVault(vault)
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))

  const { app, close } = await launchApp(packaged, data)
  try {
    const window = await app.firstWindow()
    const resize = async (width: number) => {
      await app.evaluate(({ BrowserWindow }, w) => BrowserWindow.getAllWindows()[0]?.setSize(w, 900), width)
      await expect.poll(() => window.evaluate('window.innerWidth')).toBeLessThanOrEqual(width)
      await expect
        .poll(() => window.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
        .toBe(0)
    }
    /** A mesma tela nas três larguras do design (RNF-06). */
    const shoot = async (name: string) => {
      for (const width of [480, 900, 1360]) {
        await resize(width)
        await screenshot(window, `${name}-${width}`, true)
      }
    }
    const today = () => window.getByRole('region', { name: 'The Lighthouse Keeper' })
    const others = () => window.getByRole('region', { name: 'Outras histórias' })

    // RN-07: sem nada em andamento, a mais antiga. As outras não passam de seis.
    await expect(today()).toContainText('Não iniciada')
    await expect(others().getByRole('listitem')).toHaveCount(6)
    await press(window, 'Ver todas')
    await expect(window.getByRole('heading', { name: 'Histórias', exact: true })).toBeVisible()

    // RF-23: ligar pelo formulário do deck.
    await press(window, 'Decks')
    await window.getByRole('button', { name: /^Verbs/ }).press('Enter')
    await choose(window, 'Mais ações do deck', 'Editar deck')
    const dialog = window.getByRole('dialog')
    await dialog.getByRole('checkbox', { name: 'The Lighthouse Keeper' }).press('Space')
    await dialog.getByRole('checkbox', { name: /^A Very Long/ }).press('Space')
    await shoot('deck-form')
    await dialog.getByRole('button', { name: 'Salvar' }).press('Enter')
    await expect(window.getByRole('list', { name: 'Histórias do deck' }).getByRole('listitem')).toHaveCount(2)
    expect(readFileSync(join(vault, 'decks', 'verbs-dddddddddddd', 'deck.md'), 'utf8')).toMatch(
      new RegExp(`stories: \\[\\s*${KEEPER},\\s*${LAST}\\s*\\]`),
    )
    await shoot('deck-stories')
    await press(window, 'Decks')
    await expect(window.getByRole('button', { name: /^Verbs/ })).toContainText('3 cards · 2 histórias')

    // RF-26, RN-12: folhear não pede nota nem grava nada.
    await press(window, 'Início')
    await press(window, 'Ler')
    await press(window, 'Folhear Verbs')
    const front = () => window.getByRole('group', { name: 'Frente' })
    await expect(front()).toBeFocused()
    await expect(front()).toContainText('climb')
    await expect(window.getByText('1 de 3')).toBeVisible()
    await expect(window.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    await window.keyboard.press('Space')
    await expect(window.getByRole('group', { name: 'Verso' })).toContainText('verso 0')
    await expect(window.getByRole('button', { name: /Pular|Fácil/ })).toHaveCount(0)
    await window.keyboard.press('ArrowRight')
    await expect(front()).toContainText('light')
    await expect(window.getByRole('group', { name: 'Verso' })).toHaveCount(0)
    await shoot('browse')
    await press(window, 'Próximo')
    await expect(front()).toContainText('carry')
    await window.keyboard.press('ArrowRight')
    await expect(window.getByText('3 de 3')).toBeVisible()
    await window.keyboard.press('ArrowLeft')
    await expect(front()).toContainText('light')
    expect(existsSync(join(vault, 'history'))).toBe(false)

    // RF-03: o painel continua de onde parou.
    await press(window, 'Voltar para a história')
    await window.getByRole('checkbox', { name: 'Parte 1: Marcar como lida' }).press('Space')
    await expect(window.getByRole('checkbox', { name: 'Parte 1: Lida' })).toBeChecked()
    await shoot('story-decks')
    await press(window, 'Início')
    await expect(today()).toContainText('Você parou na parte 2 de 3.')
    await expect(window.getByText('cards para revisar hoje')).toBeVisible()
    await shoot('dashboard-stories')
    await press(window, 'Continuar')
    await expect(window.getByRole('listitem').filter({ hasText: 'Você está aqui' })).toContainText('Part two.')

    // Da história ao deck, e do deck à história.
    await press(window, 'Verbs')
    await expect(window.getByRole('heading', { name: 'Verbs', exact: true })).toBeVisible()
    await press(window, 'The Lighthouse Keeper')
    await expect(window.getByRole('heading', { name: 'The Lighthouse Keeper' })).toBeVisible()
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
