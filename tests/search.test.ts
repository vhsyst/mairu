import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deleteCard } from '../src/application/decks/delete-card'
import { editCard } from '../src/application/decks/edit-card'
import { moveCard } from '../src/application/decks/move-card'
import { searchVault } from '../src/application/search/search-vault'
import { deleteStory } from '../src/application/stories/delete-story'
import { runBackupTask } from '../src/infrastructure/backups/copy-vault'
import { indexPathOf } from '../src/infrastructure/index/index-path'
import { syncIndex } from '../src/infrastructure/index/sync-index'
import { VaultIndex } from '../src/infrastructure/index/vault-index'
import { OpenVault } from '../src/main/open-vault'

const id = (name: string) => name.padEnd(12, '0')
const CREATED = '2026-12-01T10:00:00-03:00'

let folder: string
let root: string
let vaults: OpenVault
let index: VaultIndex

const write = (path: string, text: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), text)
}
const writeStory = (key: string, title: string, ...parts: string[]) =>
  write(
    `stories/${id(key)}/story.md`,
    `---\nid: ${id(key)}\ntitle: ${title}\ncreated: ${CREATED}\n---\n${parts
      .map((text, position) => `\n<!-- part: ${id(`${key}p${position}`)} -->\n\n${text}\n`)
      .join('')}`,
  )
const writeDeck = (key: string, name: string, description = '') =>
  write(`decks/${id(key)}/deck.md`, `---\nid: ${id(key)}\nname: ${name}\ncreated: ${CREATED}\nstories: []\n---\n\n${description}\n`)
const writeCard = (deck: string, key: string, front: string, back: string) =>
  write(`decks/${id(deck)}/cards/${id(key)}.md`, `---\nid: ${id(key)}\ncreated: ${CREATED}\n---\n\n${front}\n\n<!-- back -->\n\n${back}\n`)
const writeSticky = (story: string, key: string, text: string) =>
  write(`stories/${id(story)}/notes/${id(key)}.md`, `---\nid: ${id(key)}\ntype: sticky\ncreated: ${CREATED}\n---\n\n${text}\n`)

const search = (text: string, open: string | null = null) => searchVault(index, text, open && id(open))
/** Cada grupo com os ids achados. */
const found = (text: string, open: string | null = null) =>
  Object.fromEntries(search(text, open).map(({ type, results }) => [type, results.map(({ id }) => id.replace(/0+$/, ''))]))

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-search-'))
  root = join(folder, 'vault')
  for (const path of [root, join(folder, 'trash')]) mkdirSync(path)
  vaults = new OpenVault({
    dataFolder: join(folder, 'data'),
    computer: 'DESKTOP',
    version: '0.1.0',
    runBackup: runBackupTask,
    createIndex: (dataFolder, path) => (index = new VaultIndex(path, indexPathOf(dataFolder, path), syncIndex)),
    moveToTrash: async (path) => renameSync(path, join(folder, 'trash', basename(path))),
    onChange: () => {},
  })
  await vaults.create(root, 'Inglês')
  writeStory('keeper', 'The Keeper', 'He **climbed** the stairs.', 'A água is water. He climbs again.')
  writeStory('train', 'Lição de trem', '駅で電車を待つ')
  writeDeck('verbs', 'Verbs', 'To climb and to fall')
  writeDeck('nouns', 'Nouns')
  writeCard('verbs', 'climb', 'climb', 'subir')
  writeCard('verbs', 'lesson', 'lesson', 'Lição')
  writeSticky('keeper', 'sticky', 'Review *climbing* words')
  await vaults.refresh()
})
afterEach(async () => {
  await index.close()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

it('RN-63: finds stories, cards, decks and notes from the start of a word, without case or accents', () => {
  expect(found('CLIMB')).toEqual({ story: ['keeper'], card: ['climb'], deck: ['verbs'], note: ['sticky'] })
  expect(found('licao')).toEqual({ story: ['train'], card: ['lesson'] })
  expect(found('limb')).toEqual({})
  expect(found('電車')).toEqual({ story: ['train'] })
  expect(found('climb 電車')).toEqual({})
})

it('needs every word, and takes quotes, * and - as plain text', () => {
  expect(found('stairs water')).toEqual({ story: ['keeper'] })
  expect(found('stairs station')).toEqual({})
  expect(found('"stairs" -water* (He')).toEqual({ story: ['keeper'] })
  for (const text of ['"', '*', 'NEAR(', 'name:', "'; DROP TABLE items", '" OR "']) expect(() => search(text)).not.toThrow()
  expect(found('')).toEqual({})
})

it('shows where the text is, without the Markdown marks', () => {
  expect(search('stairs')).toEqual([
    {
      type: 'story',
      total: 1,
      results: [
        {
          type: 'story',
          id: id('keeper'),
          title: { text: 'The Keeper', matches: [] },
          text: { text: 'He climbed the stairs.', matches: [{ start: 15, end: 21 }] },
          part: 0,
        },
      ],
    },
  ])
  expect(search('subir')[0]?.results[0]).toMatchObject({ type: 'card', deckId: id('verbs'), deckName: 'Verbs' })
  expect(search('keeper')[0]?.results[0]).toMatchObject({ type: 'story', part: null, text: null })
})

it('lists each part and note of the open story first, and not again below', () => {
  const [open, ...others] = search('climb', 'keeper')
  expect(open).toMatchObject({
    type: 'open',
    total: 3,
    results: [
      { type: 'story', part: 0 },
      { type: 'story', part: 1 },
      { type: 'note', id: id('sticky') },
    ],
  })
  expect(others.map(({ type }) => type)).toEqual(['card', 'deck'])
  // Palavras em partes diferentes.
  expect(found('stairs water', 'keeper')).toEqual({ open: ['keeper'] })
})

it('limits each group and tells how many exist', async () => {
  for (let number = 0; number < 25; number++) writeCard('nouns', `many${number}x`, `river ${number}`, '')
  await vaults.refresh()
  expect(search('river')).toMatchObject([{ type: 'card', total: 25 }])
  expect(search('river')[0]?.results).toHaveLength(20)
})

it('follows an edit, a move and a deletion', async () => {
  const card = () => index.item(id('climb'))!
  await vaults.run((deps) =>
    editCard(deps, { id: id('climb'), revision: card().revision, front: 'jump', back: 'pular', audio: { type: 'keep' } }),
  )
  expect(found('subir')).toEqual({})
  expect(found('pular')).toEqual({ card: ['climb'] })

  await vaults.run((deps) => moveCard(deps, { id: id('climb'), revision: card().revision, deckId: id('nouns') }))
  expect(search('pular')).toMatchObject([{ total: 1, results: [{ deckName: 'Nouns' }] }])

  await vaults.run((deps) => deleteCard(deps, { id: id('climb'), revision: card().revision }))
  expect(found('pular')).toEqual({})
  // As notas saem com a história.
  const { revision } = index.item(id('keeper'))!
  await vaults.run((deps) => deleteStory(deps, { id: id('keeper'), revision, translationRevision: null, notes: 1 }))
  expect(found('climb')).toEqual({ deck: ['verbs'] })
})

it('follows what a git pull changes, adds and removes', async () => {
  writeCard('verbs', 'climb', 'crawl', 'engatinhar')
  writeCard('nouns', 'river', 'river', 'rio')
  rmSync(join(root, 'decks', id('verbs'), 'cards', `${id('lesson')}.md`))
  await vaults.refresh()
  expect(found('subir')).toEqual({})
  expect(found('engatinhar')).toEqual({ card: ['climb'] })
  expect(found('rio')).toEqual({ card: ['river'] })
  expect(found('lesson')).toEqual({})
})

it('leaves out an item with a repeated id until only one is left', async () => {
  writeCard('nouns', 'climb', 'climb', 'subir')
  await vaults.refresh()
  expect(found('subir')).toEqual({})
  rmSync(join(root, 'decks', id('nouns'), 'cards', `${id('climb')}.md`))
  await vaults.refresh()
  expect(found('subir')).toEqual({ card: ['climb'] })
})

it('RN-63: finds words of a translation, in a group of its own, and shows the part', async () => {
  const translate = (...parts: [string, string][]) =>
    write(
      `stories/${id('keeper')}/translation.md`,
      `---\nstory: ${id('keeper')}\n---\n${parts.map(([part, text]) => `\n<!-- part: ${id(part)} -->\n\n${text}\n`).join('')}`,
    )
  translate(['keeperp1', 'Ele **sobe** de novo.'], ['gone', 'Órfã.'])
  await vaults.refresh()
  const result = {
    type: 'translation',
    id: id('keeper'),
    title: { text: 'The Keeper', matches: [] },
    text: { text: 'Ele sobe de novo.', matches: [{ start: 4, end: 8 }] },
    part: 1,
  }
  expect(search('sobe')).toEqual([{ type: 'translation', total: 1, results: [result] }])
  expect(search('sobe', 'keeper')).toEqual([{ type: 'open', total: 1, results: [result] }])
  // A tradução de uma parte que não existe mais não aparece na tela.
  expect(found('orfa')).toEqual({})
  expect(found('orfa', 'keeper')).toEqual({})
})
