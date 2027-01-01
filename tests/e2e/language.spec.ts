import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ElectronApplication, expect, type Page, test } from '@playwright/test'
import type { Language } from '../../src/shared/ipc.ts'
import { type Texts, textsOf } from '../../src/shared/locales/index.ts'
import { createWav } from './create-wav.ts'
import { launchApp } from './launch-app.ts'
import { takePhotos } from './window-actions.ts'

test.describe.configure({ mode: 'parallel' })

const CREATED = 'created: 2026-12-01T10:00:00-03:00'

/** Só com texto sem acento, para nada do conteúdo parecer um texto do app em português. */
function createVault(root: string): void {
  const story = join(root, 'stories', 'lighthouse-ssssssssssss')
  const deck = join(root, 'decks', 'verbs-dddddddddddd')
  mkdirSync(join(story, 'notes'), { recursive: true })
  mkdirSync(join(deck, 'cards'), { recursive: true })
  mkdirSync(join(root, 'listening', '2026'), { recursive: true })
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ format: 1, id: 'vvvvvvvvvvvv', name: 'Study', review }))
  mkdirSync(join(root, 'audio'))
  writeFileSync(join(root, 'audio', 'part.wav'), createWav(2))
  const audios = [' audio="audio/part.wav"', '']
  const parts = [1, 2].map((part) => `<!-- part: paaaaaaaaaa${part}${audios[part - 1]} -->\n\nThe keeper climbs the tower ${part}.\n`)
  writeFileSync(
    join(story, 'story.md'),
    `---\nid: ssssssssssss\ntitle: The Lighthouse Keeper\n${CREATED}\n---\n\n${parts.join('\n')}`,
  )
  writeFileSync(
    join(story, 'notes', 'naaaaaaaaaaa.md'),
    `---\nid: naaaaaaaaaaa\ntype: sticky\n${CREATED}\n---\n\nRead it twice.\n`,
  )
  writeFileSync(join(deck, 'deck.md'), `---\nid: dddddddddddd\nname: Verbs\nstories: [ssssssssssss]\n${CREATED}\n---\n`)
  for (const [index, front] of ['climb', 'light'].entries())
    writeFileSync(
      join(deck, 'cards', `caaaaaaaaaa${index}.md`),
      `---\nid: caaaaaaaaaa${index}\n${CREATED}\n---\n\n${front}\n\n<!-- back -->\n\nback ${index}\n`,
    )
  // Um arquivo com problema, para a lista de Ajustes.
  writeFileSync(join(deck, 'cards', 'cbbbbbbbbbbb.md'), '<<<<<<< HEAD\n')
}

/** Cada arquivo do vault e o conteúdo dele. */
function snapshot(root: string): Record<string, string> {
  const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
  return Object.fromEntries(
    files.map(({ parentPath, name }) => [join(parentPath, name), readFileSync(join(parentPath, name), 'base64')]),
  )
}

function phrasesOf(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  return value && typeof value === 'object' ? Object.values(value).flatMap(phrasesOf) : []
}

/** Tudo o que se lê na tela, com os olhos ou com o leitor de tela. */
const visibleTexts = (window: Page) =>
  window.evaluate<string[]>(`(() => {
    const found = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) found.push(walker.currentNode.data)
    for (const element of document.querySelectorAll('*'))
      for (const name of ['aria-label', 'aria-valuetext', 'title', 'placeholder', 'alt'])
        if (element.hasAttribute(name)) found.push(element.getAttribute(name))
    return found.map((text) => text.trim()).filter(Boolean)
  })()`)

async function openWithVault(packaged: boolean, language: Language) {
  const folder = mkdtempSync(join(tmpdir(), `mairu-e2e-language-${language}-`))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  createVault(vault)
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Study' }]))
  writeFileSync(join(data, 'preferences.json'), JSON.stringify({ theme: 'light', language }))
  const launched = await launchApp(packaged, data)
  return { folder, data, vault, ...launched }
}

const destroyWindow = (app: ElectronApplication) =>
  app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.destroy()).catch(() => undefined)

test('RN-57, RN-58: changes the language at once, keeps it after a restart and never touches the vault', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const opened = await openWithVault(packaged, 'pt-BR')
  const { folder, data, vault } = opened
  let { app, close } = opened
  try {
    let window = await app.firstWindow()
    const heading = (name: string) => window.getByRole('heading', { name, exact: true, level: 1 })
    const pageLanguage = () => window.evaluate('document.documentElement.lang')
    await expect(heading('Bom estudo!')).toBeVisible()
    expect(await pageLanguage()).toBe('pt-BR')
    const before = snapshot(vault)

    await window.getByRole('button', { name: 'Ajustes', exact: true }).click()
    await window.getByRole('radio', { name: 'Português (Brasil)' }).focus()
    await window.keyboard.press('ArrowRight')
    await expect(heading('Settings')).toBeVisible()
    await expect(window.getByRole('radio', { name: 'English' })).toBeFocused()
    expect(await pageLanguage()).toBe('en')
    await expect.poll(() => readFileSync(join(data, 'preferences.json'), 'utf8')).toContain('"en"')
    expect(readFileSync(join(data, 'preferences.json'), 'utf8')).toContain('"light"')

    await close()
    ;({ app, close } = await launchApp(packaged, data))
    window = await app.firstWindow()
    await expect(heading('Happy studying!')).toBeVisible()
    // O campo de data é do Chromium, que segue este idioma.
    expect(await app.evaluate(({ app }) => app.getLocale())).toMatch(/^en/)
    expect(snapshot(vault)).toEqual(before)

    const refused = window.evaluate(`window.mairu.language.change('klingon')`)
    await expect(refused).rejects.toThrow('Idioma inválido')
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})

test('RN-57: a language change keeps the text being written', async ({}, testInfo) => {
  const { app, close, folder } = await openWithVault(testInfo.project.name === 'packaged', 'pt-BR')
  try {
    const window = await app.firstWindow()
    await window.getByRole('button', { name: 'Histórias', exact: true }).click()
    await window.getByRole('button', { name: /The Lighthouse Keeper/ }).click()
    await window.getByRole('button', { name: 'Mostrar as notas' }).click()
    await window.getByRole('button', { name: 'Novo post-it' }).click()
    await window.getByRole('textbox', { name: 'Seu post-it, em Markdown' }).fill('Unsaved')
    // Como em outra janela do app: na mesma, Ajustes pediria para salvar antes.
    await window.evaluate(`window.mairu.language.change('en')`)
    await expect(window.getByRole('textbox', { name: 'Your sticky note, in Markdown' })).toHaveValue('Unsaved')
  } finally {
    await destroyWindow(app)
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})

/** Iguais em todos os idiomas. */
const NAMES = ['Mairú', 'Português (Brasil)', 'Español']
const portuguese = phrasesOf(textsOf('pt-BR'))

for (const language of ['pt-BR', 'en', 'es', 'ja'] as const satisfies Language[])
  test(`RN-57: every screen is whole at 480 px and only in its language: ${language}`, async ({}, testInfo) => {
    if (process.env['MAIRU_SCREENSHOTS']) test.setTimeout(240_000)
    const t: Texts = textsOf(language)
    const own = new Set(phrasesOf(t))
    // Uma palavra igual nos dois idiomas, como "Decks", não é um erro.
    const foreign = new Set(portuguese.filter((phrase) => !own.has(phrase)))
    // Letras que o idioma não usa: pega também as frases montadas com um número.
    const accents = language === 'es' ? /[ãõçâêô]/i : /[à-ü]/i
    const { app, close, folder } = await openWithVault(testInfo.project.name === 'packaged', language)
    try {
      const window = await app.firstWindow()
      const button = (name: string) => window.getByRole('button', { name, exact: true }).first()
      const cancel = async () => {
        await window.getByRole('dialog').getByRole('button', { name: t.common.cancel, exact: true }).click()
        await expect(window.getByRole('dialog')).toHaveCount(0)
      }
      /** Uma ação do menu "Mais". */
      const choose = async (menu: string, action: string) => {
        await button(menu).click()
        await window.getByRole('menuitem', { name: action, exact: true }).click()
      }
      const check = async (screen: string) => {
        if (language !== 'pt-BR') {
          const texts = (await visibleTexts(window)).filter((text) => !NAMES.includes(text))
          expect(texts.filter((text) => foreign.has(text) || accents.test(text)), screen).toEqual([])
        }
        await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setContentSize(480, 900))
        await expect
          .poll(() => window.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
          .toBe(0)
        await takePhotos(app, window, `${screen}-${language}`)
      }

      await expect(window.getByRole('heading', { name: t.dashboard.title })).toBeVisible()
      await expect(window.getByRole('region', { name: t.listening.title })).toBeVisible()
      await check('dashboard')
      await button(t.listening.register).click()
      await check('session-form')
      await window.getByRole('dialog').getByRole('button', { name: t.listening.confirm, exact: true }).click()
      await expect(window.getByRole('alert')).toHaveText(t.listening.refusals['empty-session'])
      await window.getByLabel(t.listening.fields.title, { exact: true }).fill('Podcast')
      await window.getByLabel(t.listening.fields.minutes).fill('95')
      await window.getByRole('radio', { name: '4' }).check()
      await window.getByRole('dialog').getByRole('button', { name: t.listening.confirm, exact: true }).click()

      await button(t.navigation.listening).click()
      await expect(window.getByRole('list', { name: t.listening.sessionList })).toBeVisible()
      await check('listening')

      await button(t.navigation.review).click()
      await expect(button(t.review.showBack)).toBeVisible()
      await check('review-front')
      await button(t.review.showBack).click()
      await expect(window.getByText(t.review.hardHint)).toBeVisible()
      await check('review-back')
      for (const position of [1, 2]) {
        if (position === 2) await button(t.review.showBack).click()
        await window.getByRole('button', { name: new RegExp(`^${t.review.ratings[4].name}`) }).click()
        if (position === 1) await expect(button(t.review.showBack)).toBeVisible()
      }
      await expect(window.getByRole('heading', { name: t.review.finished })).toBeVisible()
      await check('review-end')

      await button(t.navigation.stories).click()
      await expect(window.getByText(t.stories.progress(0, 2))).toBeVisible()
      await check('stories')
      await window.getByRole('button', { name: /The Lighthouse Keeper/ }).click()
      await button(t.reading.start).click()
      await expect(window.getByText(t.reading.current)).toBeVisible()
      await button(t.reading.showNotes).click()
      await expect(window.getByText('Read it twice.')).toBeVisible()
      await check('story')
      await button(t.reading.finish).click()
      await check('finish-story')
      await cancel()
      await button(t.reading.browseDeck('Verbs')).click()
      await expect(window.getByText(t.common.position(1, 2))).toBeVisible()
      await check('browse')
      await button(t.browse.back).click()
      await choose(t.stories.more, t.stories.edit)
      await expect(window.getByRole('heading', { name: t.stories.edit })).toBeVisible()
      await check('story-editor')
      await button(t.editor.deletePart(1)).click()
      await check('delete-part')
      await cancel()
      await button(t.editor.split).click()
      await check('split-text')
      await cancel()

      await button(t.navigation.decks).click()
      await expect(window.getByRole('button', { name: /Verbs/ })).toBeVisible()
      await check('decks')
      await window.getByRole('button', { name: /Verbs/ }).click()
      await expect(window.getByRole('list', { name: t.cards.list })).toBeVisible()
      await check('deck')
      await button(t.cards.moreAt(1)).click()
      await expect(window.getByRole('menuitem', { name: t.cards.move, exact: true })).toBeVisible()
      await check('card-menu')
      await window.keyboard.press('Escape')
      await choose(t.cards.moreAt(1), t.cards.move)
      await expect(window.getByText(t.cards.noOtherDeck)).toBeVisible()
      await check('move-card')
      await cancel()
      await button(t.cards.new).click()
      await check('card-form')
      await button(t.clip.use).click()
      await window.getByLabel(t.clip.source).selectOption('audio/part.wav')
      await button(t.clip.startLater).click()
      await expect(button(t.clip.listen)).toBeEnabled()
      expect(await window.evaluate("(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth)(document.querySelector('dialog'))")).toBe(0)
      await check('clip-form')
      await cancel()
      await choose(t.decks.more, t.decks.edit)
      await expect(window.getByRole('checkbox', { name: 'The Lighthouse Keeper' })).toBeVisible()
      await check('deck-form')
      await cancel()
      await choose(t.decks.more, t.decks.delete)
      await check('delete-deck')
      await cancel()

      await button(t.navigation.settings).click()
      await expect(window.getByText(t.problems.count(1))).toBeVisible()
      await check('settings')
    } finally {
      await destroyWindow(app)
      await close().catch(() => undefined)
    }
    // Sem vault: a tela de boas-vindas e o formulário dela.
    writeFileSync(join(folder, 'data', 'recent-vaults.json'), '[]')
    const welcome = await launchApp(testInfo.project.name === 'packaged', join(folder, 'data'))
    try {
      const window = await welcome.app.firstWindow()
      await expect(window.getByRole('heading', { name: t.vaults.welcome })).toBeVisible()
      await window.getByRole('button', { name: t.vaults.create, exact: true }).click()
      await expect(window.getByText(t.vaults.folderHint)).toBeVisible()
      if (language !== 'pt-BR') expect((await visibleTexts(window)).filter((text) => foreign.has(text))).toEqual([])
      await takePhotos(welcome.app, window, `welcome-${language}`)
    } finally {
      await welcome.close().catch(() => undefined)
      rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
    }
  })
